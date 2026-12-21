import "server-only";
import { Resend } from "resend";
import { serviceClient } from "@/lib/supabase/admin";
import { money } from "@/lib/catalog";
import { promotion } from "./queries/promotion";
import { replyAddress } from "./queries/storeInfo";
import type { Database } from "@/types/database";
type Notice =
  Database["public"]["Functions"]["claim_market_mail"]["Returns"][number];
export async function marketMessage(row: Notice, site: string) {
  const url = (path: string) => new URL(path, site).href;
  if (row.kind === "cart")
    return {
      subject: "Your Fabrique bag is waiting",
      text:
        "Still considering a piece? Return to your bag to check availability and current prices. Items are not reserved.\n\n" +
        url("/cart") +
        "\n\nTurn off cart reminders in your account: " +
        url("/account/notifications"),
    };
  if (row.kind === "status") {
    const id = row.reference_id.slice(0, 8).toUpperCase();
    return {
      subject: "Fabrique · Order #" + id + " · " + row.stage,
      text:
        "Your order #" +
        id +
        " is now " +
        row.stage +
        ".\n\nIf you have a question, include your order number when contacting us. " +
        url("/contact"),
    };
  }
  const offer = await promotion("WELCOME10", undefined, row.recipient);
  const now = Date.now();
  const available =
    offer?.active &&
    Date.parse(offer.starts_at) <= now &&
    (!offer.ends_at || Date.parse(offer.ends_at) > now) &&
    (!offer.usage_limit || offer.total_count < offer.usage_limit) &&
    offer.customer_count < offer.per_customer_limit;
  const discount = available
    ? offer.percent_off
      ? offer.percent_off +
        "% off, up to " +
        money(offer.max_discount, offer.currency)
      : money(offer.amount_off!, offer.currency) + " off"
    : "";
  const welcome = available
    ? "Use " +
      offer.code +
      " at checkout for " +
      discount +
      " on merchandise of " +
      money(offer.minimum, offer.currency) +
      " or more. Availability and coupon limits apply.\n\n"
    : "";
  return {
    subject: "Welcome to Fabrique",
    text:
      "Thank you for joining our mailing list.\n\n" +
      welcome +
      url("/shop") +
      "\n\nUnsubscribe: " +
      url("/unsubscribe?token=" + row.reference_id),
  };
}
export async function deliverMarket() {
  const key = process.env.RESEND_API_KEY,
    from = process.env.EMAIL_FROM,
    site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!key || !from || !site) throw Error("Mail unavailable");
  const db = serviceClient();
  const { data, error } = await db.rpc("claim_market_mail");
  if (error) throw error;
  const client = new Resend(key);
  const replyTo = data.length ? await replyAddress() : undefined;
  let sent = 0;
  for (const row of data) {
    try {
      const message = await marketMessage(row, site);
      const result = await client.emails.send(
        { from, to: row.recipient, replyTo, ...message },
        { idempotencyKey: "market/" + row.mid },
      );
      if (!result.data || result.error) continue;
      const saved = await db
        .from("market_mail")
        .update({ sent_at: new Date().toISOString(), lease_until: null })
        .eq("id", row.mid);
      if (!saved.error) sent++;
    } catch {
      continue;
    }
  }
  return { sent, claimed: data.length };
}
