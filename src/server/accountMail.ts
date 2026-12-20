import "server-only";
import { Resend } from "resend";
import { serviceClient } from "@/lib/supabase/admin";
export async function deliverUpdates() {
  const key = process.env.RESEND_API_KEY,
    from = process.env.EMAIL_FROM;
  if (!key || !from) throw Error("Mail unavailable");
  const client = new Resend(key);
  const db = serviceClient();
  const { data, error } = await db.rpc("claim_account_mail");
  if (error) throw error;
  let sent = 0;
  for (const row of data) {
    const result = await client.emails.send(
      {
        from,
        to: row.recipient,
        subject: "Fabrique · Account update",
        text:
          row.body +
          "\n\nView your updates or manage email preferences in your Fabrique account.",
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
