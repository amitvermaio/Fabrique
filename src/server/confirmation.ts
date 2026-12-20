import { replyAddress } from "./queries/storeInfo";
import "server-only";
import { Resend } from "resend";
import { serviceClient } from "@/lib/supabase/admin";
import { money } from "@/lib/catalog";

export async function confirmOrder(oid: string) {
  const db = serviceClient();
  const lease = await db.rpc("claim_confirmation", { oid });
  if (lease.error) throw lease.error;
  if (!lease.data) {
    const { data, error } = await db
      .from("checkout_attempts")
      .select("mail_sent_at,mail_queued_at")
      .eq("order_id", oid)
      .single();
    if (error || (data.mail_queued_at && !data.mail_sent_at))
      throw Error("Delivery in progress");
    return;
  }
  try {
    const { data, error } = await db
      .from("orders")
      .select(
        "email,total,currency,order_items(product_name,quantity,size,color,sku)",
      )
      .eq("id", oid)
      .single();
    if (error) throw error;
    if (data.total === null) throw Error("Missing order total");
    const from = process.env.EMAIL_FROM;
    if (!from || !process.env.RESEND_API_KEY) throw Error("Mail unavailable");
    const items = data.order_items
      .sort((a, b) => a.sku.localeCompare(b.sku))
      .map(
        (i) =>
          i.quantity +
          " × " +
          i.product_name +
          " · " +
          i.color +
          " · " +
          i.size,
      );
    const sent = await new Resend(process.env.RESEND_API_KEY).emails.send(
      {
        from,
        replyTo: await replyAddress(),
        to: data.email,
        subject: "Fabrique · Order confirmed " + oid.slice(0, 8).toUpperCase(),
        text: [
          "Thank you for shopping with Fabrique.",
          "Order " + oid,
          "",
          ...items,
          "",
          "Total paid " + money(data.total, data.currency),
          "",
          "This is a test-mode order. No real payment was taken.",
        ].join("\n"),
      },
      { idempotencyKey: "confirmation/" + oid },
    );
    if (sent.error || !sent.data) throw Error("Mail failed");
    const saved = await db
      .from("checkout_attempts")
      .update({
        mail_sent_at: new Date().toISOString(),
        mail_lease_until: null,
      })
      .eq("order_id", oid);
    if (saved.error) throw saved.error;
  } catch (error) {
    await db
      .from("checkout_attempts")
      .update({ mail_lease_until: null })
      .eq("order_id", oid);
    throw error;
  }
}
