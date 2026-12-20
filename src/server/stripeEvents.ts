import "server-only";
import { serviceClient } from "@/lib/supabase/admin";
import { confirmOrder } from "./confirmation";
import { testStripe } from "./stripe";
import { receiveStripe } from "./webhook";

export async function processWebhook(raw: string, signature: string | null) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (
    !secret?.startsWith("whsec_") ||
    !process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")
  )
    return 503;
  return receiveStripe(raw, signature, secret, {
    async intentMetadata(id) {
      return (await testStripe().paymentIntents.retrieve(id)).metadata;
    },
    async refunds(charge) {
      const results = [];
      for await (const row of testStripe().refunds.list({
        charge,
        limit: 100,
      })) {
        if (row.status === "succeeded")
          results.push({ id: row.id, amount: row.amount });
      }
      return results;
    },
    async apply(message) {
      const { error } = await serviceClient().rpc("process_stripe_event", {
        payload: message,
      });
      if (error) throw error;
      if (message.kind === "paid") await confirmOrder(message.order);
    },
  });
}
