import "server-only";
import { testStripe } from "./stripe";
import { serviceClient } from "@/lib/supabase/admin";
export async function checkStripe(
  intent: string,
  event?: { id: string; type: string },
) {
  const db = serviceClient();
  const { data: p, error } = await db
    .from("payments")
    .select("id,order_id")
    .eq("stripe_payment_intent", intent)
    .maybeSingle();
  if (error) throw error;
  if (!p) return null;
  const stripe = testStripe();
  const checked_at = new Date().toISOString();
  const pi = await stripe.paymentIntents.retrieve(intent, {
    expand: ["latest_charge.balance_transaction"],
  });
  if (pi.livemode || pi.id !== intent || pi.metadata.order_id !== p.order_id)
    throw Error("Wrong payment");
  const ch = typeof pi.latest_charge === "object" ? pi.latest_charge : null;
  const balance =
    typeof ch?.balance_transaction === "object" ? ch.balance_transaction : null;
  const dispute = ch?.disputed
    ? ((await stripe.disputes.list({ payment_intent: intent, limit: 1 }))
        .data[0]?.status ?? "disputed")
    : null;
  const snapshot = {
    checked_at,
    status: pi.status,
    amount: pi.amount,
    currency: pi.currency.toUpperCase(),
    refunded: ch?.amount_refunded ?? 0,
    method:
      ch?.payment_method_details?.type ??
      pi.last_payment_error?.payment_method?.type ??
      null,
    fee: balance?.fee ?? null,
    fee_currency: balance?.currency.toUpperCase() ?? null,
    dispute,
  };
  const saved = await db.rpc("record_payment_check", {
    pid: p.id,
    snapshot,
    event_id: event?.id,
    event_kind: event?.type,
  });
  if (saved.error) throw saved.error;
  return snapshot;
}
