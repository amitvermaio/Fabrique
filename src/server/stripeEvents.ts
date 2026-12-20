import "server-only";
import { serviceClient } from "@/lib/supabase/admin";
import { confirmOrder } from "./confirmation";
import { testStripe } from "./stripe";
import { z } from "zod";
import { checkStripe } from "./paymentCheck";
import { deliverRefunds } from "./refundMail";
import { receiveStripe, applyProviderEvent } from "./webhook";

export async function processWebhook(raw: string, signature: string | null) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (
    !secret?.startsWith("whsec_") ||
    !process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")
  )
    return 503;
  return receiveStripe(raw, signature, secret, services);
}
const services: Parameters<typeof receiveStripe>[3] = {
  async inspect(intent, event) {
    await checkStripe(intent, event);
  },
  async refundIntent(intent) {
    return testStripe().paymentIntents.retrieve(intent);
  },
  async intentMetadata(id) {
    return (await testStripe().paymentIntents.retrieve(id)).metadata;
  },
  async refunds(charge) {
    const results = [];
    for await (const row of testStripe().refunds.list({
      charge,
      limit: 100,
    })) {
      const request = z.uuid().safeParse(row.metadata?.refund_request);
      results.push({
        id: row.id,
        amount: row.amount,
        request_id: request.success ? request.data : undefined,
        status:
          row.status === "canceled"
            ? ("cancelled" as const)
            : row.status === "succeeded"
              ? ("succeeded" as const)
              : row.status === "failed"
                ? ("failed" as const)
                : ("pending" as const),
      });
    }
    return results;
  },
  async apply(message) {
    const { error } = await serviceClient().rpc(
      message.kind === "refund" ? "apply_refund_event" : "process_stripe_event",
      {
        payload: message,
      },
    );
    if (error) throw error;
    if (message.intent) await checkStripe(message.intent).catch(() => null);
    if (message.kind === "refund") await deliverRefunds(message.order);
    if (message.kind === "paid") await confirmOrder(message.order);
  },
};
// Replay provider-originated events only. A PaymentIntent snapshot cannot authorize fulfillment.
export async function replayEvents(intent: string) {
  const stripe = testStripe();
  const list = await stripe.events
    .list({
      types: [
        "payment_intent.succeeded",
        "payment_intent.payment_failed",
        "charge.refunded",
        "refund.updated",
        "refund.created",
        "refund.failed",
      ],
      limit: 100,
    })
    .autoPagingToArray({ limit: 500 });
  let matched = 0;
  let failed = false;
  for (const event of list.reverse()) {
    const row = event.data.object;
    if (
      !("id" in row && row.id === intent) &&
      !("payment_intent" in row && row.payment_intent === intent)
    )
      continue;
    if ((await applyProviderEvent(event, services)) !== 200) failed = true;
    matched++;
  }
  if (failed) throw Error("Event replay failed");
  return matched;
}
