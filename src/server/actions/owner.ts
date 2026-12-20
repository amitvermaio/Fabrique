"use server";
import { revalidatePath, updateTag } from "next/cache";
import { command, type Command } from "@/schemas/admin";
import { adminSession } from "@/server/queries/settings";
import { serviceClient } from "@/lib/supabase/admin";
import { testStripe } from "@/server/stripe";
import { deliverUpdates } from "@/server/accountMail";

type Result = { ok: true; data: string } | { ok: false; error: string };
export async function changeOrders(input: Command): Promise<Result> {
  const db = await adminSession();
  if (!db) return { ok: false, error: "Owner access required." };
  const parsed = command.safeParse(input);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };
  const { ids, operation, ...fields } = parsed.data;
  const result = await db.rpc("admin_change_orders", {
    ids,
    operation,
    fields,
  });
  if (result.error)
    return {
      ok: false,
      error:
        result.error.message === "Tracking required"
          ? "Add a tracking number to each order before shipping."
          : "No changes made. Refresh and check each order’s current status.",
    };
  let message = "Changes saved";
  if (operation === "expire") {
    try {
      const { data } = await serviceClient()
        .from("checkout_attempts")
        .select("session_id")
        .eq("order_id", ids[0])
        .single();
      if (!data?.session_id) throw Error();
      await testStripe().checkout.sessions.expire(data.session_id);
      message = "Expiration requested. Waiting for Stripe confirmation.";
    } catch {
      return {
        ok: false,
        error:
          "Could not expire this Stripe session. Refresh the order before retrying.",
      };
    }
  }
  if (operation === "shipped") {
    try {
      const result = await deliverUpdates(ids);
      message =
        "Marked shipped. " +
        result.sent +
        " emails sent. Eligible remaining notices are queued.";
    } catch {
      message = "Marked shipped. Shipment email queued for delivery.";
    }
  }
  if (operation === "cancelled") {
    updateTag("catalog");
    message =
      "Cancelled and stock restored. Review the payment for a separate refund.";
  }
  revalidatePath("/admin", "layout");
  revalidatePath("/account/orders", "layout");
  return { ok: true, data: message };
}
