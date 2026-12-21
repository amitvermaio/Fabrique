import Stripe from "stripe";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { sessionParams } from "../src/server/session.ts";
for (const path of [".env.local", ".env"])
  if (existsSync(path)) process.loadEnvFile(path);
const env = process.env;
function check(name, ok) {
  process.stdout.write((ok ? "PASS " : "FAIL ") + name + "\n");
  if (!ok) process.exitCode = 1;
}
const key = env.STRIPE_SECRET_KEY || "";
check("STRIPE_SECRET_KEY (test)", /^sk_test_[a-zA-Z0-9]+$/.test(key));
check(
  "NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY (test)",
  /^pk_test_[a-zA-Z0-9]+$/.test(env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || ""),
);
check(
  "STRIPE_WEBHOOK_SECRET",
  /^whsec_.+/.test(env.STRIPE_WEBHOOK_SECRET || ""),
);
const site = URL.parse(env.NEXT_PUBLIC_SITE_URL || "");
check(
  "NEXT_PUBLIC_SITE_URL",
  site &&
    ["https:", "http:"].includes(site.protocol) &&
    !site.username &&
    !site.password,
);
for (const name of [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  "RESEND_API_KEY",
  "EMAIL_FROM",
])
  check(name, !!env[name]?.trim());
if (site && /^sk_test_[a-zA-Z0-9]+$/.test(key)) {
  const stripe = new Stripe(key, { timeout: 15000, maxNetworkRetries: 1 });
  const id = randomUUID();
  let session;
  try {
    const params = sessionParams({
      id,
      key: randomUUID(),
      email: "verification@example.invalid",
      total: 249900,
      expires: new Date(Date.now() + 3600000).toISOString(),
      site: site.origin,
    });
    // A verifier expiry must not enter the store order webhook path.
    params.metadata = { verification: id };
    delete params.payment_intent_data;
    session = await stripe.checkout.sessions.create(params, {
      idempotencyKey: "verify/" + id,
    });
    check(
      "Hosted test Checkout session",
      !session.livemode &&
        session.id.startsWith("cs_test_") &&
        session.amount_total === 249900 &&
        session.currency === "inr" &&
        session.metadata?.verification === id &&
        !!session.url,
    );
  } catch (e) {
    check(
      "Checkout creation (" +
        (e instanceof Stripe.errors.StripeError ? e.type : "request error") +
        ")",
      false,
    );
  }
  if (session && !session.livemode) {
    try {
      check(
        "Unpaid session expired",
        (await stripe.checkout.sessions.expire(session.id)).status ===
          "expired",
      );
    } catch {
      check("Expire the unpaid session in Stripe", false);
    }
  }
} else
  check(
    "Checkout creation skipped until the test secret and URL are set",
    false,
  );
process.stdout.write(
  "Webhook delivery and email require the manual check in context/0015-demo-ci.md.\n",
);
