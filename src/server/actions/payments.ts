"use server";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { adminSession } from "@/server/queries/settings";
import { logPayment } from "@/server/queries/payments";
import { refundInput, type RefundInput } from "@/schemas/payments";
import { serviceClient } from "@/lib/supabase/admin";
import { testStripe } from "@/server/stripe";
import { checkStripe } from "@/server/paymentCheck";
import { replayEvents } from "@/server/stripeEvents";
import { refundPlan, stripeRequest } from "@/server/refunds";
type Result = { ok: true; data: string } | { ok: false; error: string };
const fail = (error: string): Result => ({ ok: false, error });
const denied = fail("Owner access required.");
function refresh() {
  revalidatePath("/admin", "layout");
  revalidatePath("/account/orders", "layout");
}
export async function refundPayment(raw: RefundInput): Promise<Result> {
  const db = await adminSession();
  if (!db) return denied;
  const input = refundInput.safeParse(raw);
  if (!input.success) return fail(input.error.issues[0].message);
  const v = input.data;
  const { data: p } = await db
    .from("admin_payments")
    .select("*")
    .eq("id", v.payment)
    .single();
  if (!p) return fail("Payment unavailable.");
  const retry = p.request_state === "reserved" && p.request_id === v.request;
  if (retry) {
    const { data: r } = await db
      .from("refund_requests")
      .select("created_at,return_id")
      .eq("id", v.request)
      .single();
    if (
      !r ||
      (v.returnId && r.return_id !== v.returnId) ||
      Date.now() - Date.parse(r.created_at) >= 23 * 3600000 ||
      v.amount !== p.request_amount ||
      v.reason !== p.reason ||
      v.restore !== p.restore
    )
      return fail("Check the original request in Stripe before proceeding.");
    await logPayment(db, "refund.retry", p.id);
  }
  const plan = refundPlan(retry ? { ...p, request_id: null } : p, v);
  if (!plan) return fail("Balance or status changed. Refresh this page.");
  const intent = p.stripe_payment_intent;
  try {
    const live = await checkStripe(intent);
    if (
      !live ||
      live.status !== "succeeded" ||
      live.amount !== p.amount ||
      live.currency !== p.currency ||
      live.refunded !== p.refunded ||
      (live.dispute &&
        !["won", "warning_closed", "prevented"].includes(live.dispute))
    )
      return fail("Stripe differs from this payment. Resync before refunding.");
  } catch {
    return fail("Stripe test mode unavailable. Check the test key and retry.");
  }
  if (!retry) {
    const reserved = v.returnId
      ? await db.rpc("reserve_return_refund", {
          ...plan,
          return_key: v.returnId,
        })
      : await db.rpc("reserve_refund", plan);
    if (reserved.error)
      return fail(
        "Another request or payment change blocked this refund. Refresh before retrying.",
      );
  }
  const { params, options } = stripeRequest(intent, plan);
  try {
    const result = await testStripe().refunds.create(params, options);
    const saved = await serviceClient()
      .from("refund_requests")
      .update({ stripe_id: result.id, state: "submitted" })
      .eq("id", v.request)
      .eq("state", "reserved");
    if (saved.error) throw saved.error;
    refresh();
    return {
      ok: true,
      data: "Refund submitted. Waiting for Stripe confirmation.",
    };
  } catch (error) {
    const rejected =
      error instanceof Error &&
      "type" in error &&
      [
        "StripeInvalidRequestError",
        "StripeAuthenticationError",
        "StripePermissionError",
        "StripeCardError",
      ].includes(String(error.type));
    if (rejected)
      await serviceClient()
        .from("refund_requests")
        .update({ state: "failed" })
        .eq("id", v.request)
        .eq("state", "reserved");
    refresh();
    return fail(
      rejected
        ? "Stripe rejected the request. Check the payment in Stripe."
        : "Outcome uncertain. Resync from Stripe before retrying the same request.",
    );
  }
}
export async function resyncPayment(raw: string): Promise<Result> {
  const db = await adminSession();
  if (!db) return denied;
  const id = z.uuid().safeParse(raw);
  if (!id.success) return fail("Invalid payment");
  const { data: p } = await db
    .from("admin_payments")
    .select("id,stripe_payment_intent")
    .eq("id", id.data)
    .single();
  if (!p) return fail("Payment unavailable");
  await logPayment(db, "payment.resync", p.id);
  try {
    const intent = p.stripe_payment_intent;
    if (!(await checkStripe(intent))) return fail("Payment unavailable");
    const count = await replayEvents(intent);
    refresh();
    return {
      ok: true,
      data:
        "Stripe checked · " +
        count +
        " matching events reviewed. Verify any remaining differences.",
    };
  } catch {
    refresh();
    return fail(
      "Could not finish resync. Check Stripe test credentials and webhook delivery.",
    );
  }
}
