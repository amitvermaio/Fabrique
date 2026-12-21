"use server";
import { permit, slowDown } from "@/server/rateLimit";
import { cookies } from "next/headers";
import {
  checkoutSchema,
  selectionSchema,
  type CheckoutInput,
  type Selection,
} from "@/schemas/checkout";
import {
  checkoutQuote,
  identity,
  type CheckoutQuote,
} from "@/server/queries/checkout";
import { CartError } from "@/server/cart";
import { testStripe } from "@/server/stripe";
import { sessionParams } from "@/server/session";
import { serviceClient } from "@/lib/supabase/admin";
type Result<T> = { ok: true; data: T } | { ok: false; error: string };
const fail = (error: string) => ({ ok: false as const, error });
export async function preview(raw: Selection): Promise<Result<CheckoutQuote>> {
  const parsed = selectionSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  try {
    if (parsed.data.code && !(await permit("coupon"))) return fail(slowDown);
    const { user } = await identity();
    return {
      ok: true,
      data: await checkoutQuote(parsed.data, user?.id, user?.email),
    };
  } catch (e) {
    return fail(
      e instanceof CartError
        ? e.message
        : "Could not refresh your order. Please retry.",
    );
  }
}
export async function beginCheckout(
  raw: CheckoutInput,
): Promise<Result<string>> {
  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) return fail(parsed.error.issues[0].message);
  const { selection: s, form, token, viewer } = parsed.data;
  const { email: contact, save, ...address } = form;
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (
    !site ||
    !process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_") ||
    !process.env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_")
  )
    return fail(
      "Stripe test payments are not configured yet. Your cart has been kept.",
    );
  let oid: string | undefined;
  try {
    if (s.code && !(await permit("coupon"))) return fail(slowDown);
    const { db, user } = await identity();
    if (viewer !== (user?.id ?? null))
      return fail("Your session changed. Reload checkout.");
    const email = user?.email ?? contact;
    const { quote } = await checkoutQuote(s, user?.id, email);
    if (quote.couponError) return fail(quote.couponError);
    const service = serviceClient();
    const reservation = await service.rpc("reserve_checkout", {
      payload: {
        owner: user?.id ?? null,
        email,
        address,
        method: s.method,
        code: s.code,
        expected: quote.total,
        from_cart: !s.direct,
        guest_cart: user || s.direct ? null : token,
        lines: Object.entries(s.quantities).map(([variant_id, quantity]) => ({
          variant_id,
          quantity,
        })),
      },
    });
    if (reservation.error)
      return fail(
        "The price, available stock or coupon eligibility changed. Check your order and retry.",
      );
    oid = reservation.data;
    const { data: a, error } = await service
      .from("checkout_attempts")
      .select("access_token,attempt_key,expires_at")
      .eq("order_id", oid)
      .single();
    if (error) throw error;
    if (user && save) {
      const saved = await db
        .from("addresses")
        .insert({ ...address, user_id: user.id });
      if (saved.error)
        throw new CartError(
          "Could not save this address. Try again without saving.",
        );
    }
    const stripe = testStripe();
    const session = await stripe.checkout.sessions.create(
      sessionParams({
        id: oid,
        key: a.attempt_key,
        email,
        total: quote.total,
        expires: a.expires_at,
        site,
      }),
      { idempotencyKey: "checkout/" + oid },
    );
    if (
      !session.url ||
      session.livemode ||
      session.amount_total !== quote.total ||
      session.currency !== "inr"
    )
      throw Error("Invalid session");
    const jar = await cookies();
    const options = {
      httpOnly: true,
      secure: new URL(site).protocol === "https:",
      sameSite: "lax" as const,
      path: "/",
      maxAge: 7 * 86400,
    };
    if (!user) jar.set("fabrique-order-" + oid, a.access_token, options);
    if (!user && !s.direct) jar.set("fabrique-bag-order", oid, options);
    const bound = await service
      .from("checkout_attempts")
      .update({ session_id: session.id })
      .eq("order_id", oid)
      .is("session_id", null)
      .select("order_id")
      .single();
    if (bound.error) throw bound.error;
    return { ok: true, data: session.url };
  } catch (e) {
    if (oid) await serviceClient().rpc("abort_checkout", { oid });
    return fail(
      e instanceof CartError
        ? e.message
        : "Could not open Stripe Checkout. Your cart has been kept.",
    );
  }
}
