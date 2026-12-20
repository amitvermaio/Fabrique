import { replyAddress } from "./queries/storeInfo";
import "server-only";
import { Resend } from "resend";
import { serviceClient } from "@/lib/supabase/admin";
import { money } from "@/lib/catalog";
export async function deliverRefunds(oid?: string) {
  const key = process.env.RESEND_API_KEY,
    from = process.env.EMAIL_FROM;
  if (!key || !from) return 0;
  const client = new Resend(key),
    db = serviceClient();
  const { data, error } = await db.rpc("claim_refund_mail", { oid });
  if (error) throw error;
  const replyTo = data.length ? await replyAddress() : undefined;
  let sent = 0;
  for (const row of data) {
    const result = await client.emails.send(
      {
        from,
        replyTo,
        to: row.recipient,
        subject: "Fabrique · Refund confirmed for #" + row.order_id.slice(0, 8),
        text:
          "Your refund of " +
          money(row.amount, row.currency) +
          " for order " +
          row.order_id +
          " has been confirmed for the original payment method.\n\nThis is a test-mode order. No real funds moved.",
      },
      { idempotencyKey: "refund/" + row.rid },
    );
    if (result.error || !result.data) continue;
    const marked = await db
      .from("refund_mail")
      .update({ sent_at: new Date().toISOString(), lease_until: null })
      .eq("refund_id", row.rid);
    if (!marked.error) sent++;
  }
  return sent;
}
