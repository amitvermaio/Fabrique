import "server-only";
import Stripe from "stripe";
export function testStripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key?.startsWith("sk_test_")) throw Error("Stripe test mode is required");
  const fixture =
    process.env.E2E_STRIPE_MODE === "fixture" &&
    key === "sk_test_fabrique_local_fixture" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === "http://127.0.0.1:54321" &&
    process.env.NEXT_PUBLIC_SITE_URL === "http://127.0.0.1:3100";
  if (process.env.E2E_STRIPE_MODE === "fixture" && !fixture)
    throw Error("Local fixtures require isolated services");
  return new Stripe(key, {
    ...(fixture
      ? { host: "127.0.0.1", port: 3199, protocol: "http" as const }
      : {}),
    timeout: 12000,
    maxNetworkRetries: 1,
  });
}
