import "server-only";
import Stripe from "stripe";
export function testStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_")) throw Error("Stripe test mode is required");
  return new Stripe(key, { timeout: 12000, maxNetworkRetries: 1 });
}
