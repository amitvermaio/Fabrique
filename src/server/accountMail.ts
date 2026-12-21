import { replyAddress } from "./queries/storeInfo";
import "server-only";
import { Resend } from "resend";
import { serviceClient } from "@/lib/supabase/admin";
export async function deliverUpdates(shipments?: string[]) {
  const key = process.env.RESEND_API_KEY,
    from = process.env.EMAIL_FROM;
  if (!key || !from) throw Error("Mail unavailable");
  const client = new Resend(key);
  const db = serviceClient();
  const { data, error } = shipments
    ? await db.rpc("claim_updates", { shipments })
    : await db.rpc("claim_account_mail");
  if (error) throw error;
  const replyTo = data.length ? await replyAddress() : undefined;
  let sent = 0;
  for (const row of data) {
    const result = await client.emails.send(
      {
        from,
        replyTo,
        to: row.recipient,
        subject: row.body.includes(" has shipped.")
          ? "Fabrique · Your order has shipped"
          : row.body.startsWith("Order ")
            ? "Fabrique · " + row.body
            : "Fabrique · Account update",
        text:
          row.body +
          (row.body.includes(" has shipped.")
            ? "\n\nThank you for shopping with Fabrique."
            : "\n\nView your updates or manage email preferences in your Fabrique account."),
      },
      { idempotencyKey: "account/" + row.notice_id },
    );
    if (result.error || !result.data) continue;
    const marked = await db
      .from("account_notifications")
      .update({ sent_at: new Date().toISOString(), lease_until: null })
      .eq("id", row.notice_id);
    if (!marked.error) sent++;
  }
  return { sent, claimed: data.length };
}
