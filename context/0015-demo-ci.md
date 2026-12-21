# 0015 — Demo accounts, end-to-end purchases and CI

- Date: 2026-12-21
- Author: Codex
- Commit: see git log for message
- Related: [Checkout](0008-stripe-checkout.md), [Owner orders](0010-owner-panel.md), [Refunds](0011-admin-payments.md), [Quality](0014-quality.md)

## What changed (summary)

Added repeatable local Auth provisioning, separate scripted and hosted payment journeys, a test Checkout verifier and GitHub Actions. The root README covers local setup, a separate hosted test project, Vercel and a client walkthrough.

## Why

A client demo needs repeatable catalog and role setup. CI should prove real application behavior, including changes made by verified webhooks, even when third-party secrets are unavailable. A separate hosted path exercises Stripe's actual payment UI when keys are available.

## Details

### Disposable local accounts only

These public dummy credentials are restricted to a private, disposable local Supabase project. Never copy them to a deployed project or expose local services publicly.

| Role | Test email | Test password | Entry |
| --- | --- | --- | --- |
| Owner | admin@fabrique.example | Local-Owner-4242! | /login then /admin |
| Customer | customer@fabrique.example | Local-Buyer-4242! | /login then /account |

- `scripts/demo.mjs` obtains credentials from the local Supabase CLI. It checks the loopback origin, uses the Fabrique Docker database and refuses Vercel. It creates confirmed users via the Auth admin API and applies the requested profile roles after the signup trigger. It refuses to repurpose an existing user without the expected admin-controlled app metadata marker. Rerunning does not reset passwords or clear order history.
- `supabase/seed.sql` uses a transaction and advisory lock. Natural keys preserve edited prices, stock and coupon settings. A repeated seed can fill absent variants, first photos, collection links and anonymous reviews for identifiable demo SKUs. The SQL itself contains no account credentials. No schema, policy or RPC changes.
- `e2e/purchase.spec.ts` uses separate customer and owner contexts. `e2e/cart.spec.ts` covers wishlist, coupon rejection, application and removal. The purchase suite also checks a saved wishlist across sign-out and sign-in. `playwright.config.ts` selects the test port and prevents reuse of another server in provider mode.
- `e2e/providers.ts` exposes a loopback fixture only during the purchase test. `src/server/stripe.ts` uses a local Stripe host only with fixture mode, the dummy key, local database and exact fixture app origin. The hosted branch uses the ordinary test SDK. Mail is captured locally during both automated purchase journeys. The existing signature check, event idempotency and database RPCs remain in force.
- The runner supplies internal E2E_STRIPE_MODE, E2E_PRODUCTION, role login variables and RESEND_BASE_URL. Do not add these to a deployment. `scripts/stripe-verify.mjs` reads the shell, .env.local, then .env, checking Stripe, Supabase, site and Resend settings. It uses the app's session builder with verification-only metadata and expires the unpaid session. A valid API call does not prove the signing secret, matching publishable key or email delivery.
- `.github/workflows/ci.yml` uses Node 22, pinned pnpm via packageManager, Chromium and local Supabase for pull requests, main pushes and manual runs. It repeats seeding before the production build. No external service credentials are required.

## How it works (flow)

1. Customer signs in and cannot enter /admin. Browse the shop, search Oxford, select M, add one shirt to the cart, check out and fill the delivery form.
2. Checkout recalculates the price and reserves inventory. The fixture responds to Stripe SDK requests and delivers a signed checkout.session.completed twice. Hosted mode fills the test card on Stripe's test checkout and waits for forwarded Stripe events.
3. The webhook marks the order paid, decrements one unit, clears the cart and sends a confirmation to the capture server. Assertions check the confirmation, inventory and cart.
4. The owner searches the orders table by the exact UUID, processes the order, saves tracking, confirms shipping and submits a full refund with stock restoration. The fixture delivers charge.refunded twice. The test waits for the recorded refund, verifies replenished inventory, refund email count and the customer's refunded order page.

## How to test / verify

Run `pnpm install --frozen-lockfile`, `pnpm exec playwright install chromium`, `pnpm exec supabase start`, `pnpm demo:seed` and `pnpm demo:test`. The latter repeats the seed, builds and runs Playwright. Keep ports 3100 and 3199 available. For standard checks use `pnpm lint`, `pnpm typecheck`, `pnpm test` and `pnpm build`.

### Local verification results

Lint, type generation, type checking, all 106 unit tests and the production build passed. Playwright passed 45 tests with three device-specific skips. The two desktop account journeys share demo data and run once. The mobile layout check runs only on mobile. Two complete signed checkout runs left two refunded orders, two sales and two restorations. FAB-001-M returned to 13 units. Reseeding preserved 40 products, 150 variants and one account per demo role. The verifier reported the missing provider credentials, so hosted payment and real inbox delivery remain unverified.

### Manual verification checklist

1. Start Docker and the local Supabase project. Run `pnpm demo:seed`. Put the local project URL, anon key and service role key from `pnpm exec supabase status` in the matching .env.local variables from .env.example. Set NEXT_PUBLIC_SITE_URL to `http://127.0.0.1:3000`. Keep this file private.
2. Enable cards for an INR-capable Stripe sandbox. Set STRIPE_SECRET_KEY and NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY from the same sandbox. Set RESEND_API_KEY and EMAIL_FROM to a verified sender. Use a test recipient you control for the manual payment. Demo addresses do not receive real mail.
3. Run `stripe login` and then `stripe listen --forward-to localhost:3000/api/webhooks/stripe`. Keep this terminal open. Set STRIPE_WEBHOOK_SECRET to the listener's current signing secret. Restart the app after any change. For deployment use the deployed endpoint's own signing secret.
4. In another terminal run `pnpm stripe:verify`. Confirm the environment checks, hosted test session and expiry pass. Start `pnpm demo:dev` for the local project. Open the exact configured origin. For automated hosted verification instead, leave port 3000 free and run `pnpm demo:hosted` with the listener still running.
5. In a fresh guest window search for Oxford Cotton Shirt, select M and record its stock. Add one to the cart and enter a controlled email and valid test address. On Stripe Checkout enter **4242 4242 4242 4242**, a future expiry and a three-digit test CVC. Submit once. Watch the CLI for successful webhook responses and wait for the thank-you page.
6. Check that the confirmation arrives once. Find the order in /admin/orders using the demo owner in a separate browser. Confirm Paid, the exact INR total and a succeeded PaymentIntent. Check /admin/inventory for a one-unit decrement. Confirm the customer cart is empty.
7. Start processing, save a tracking number and mark shipped. Select Refund, leave the full balance, choose the customer-request reason, check stock restoration, review and confirm. Wait for Stripe's refund webhook and refresh the detail. Confirm Refunded, a succeeded refund in /admin/payments and the Stripe sandbox, the original inventory count and one refund email.

## Known limitations / TODO

The real Stripe UI may vary by country, saved Link sessions and Stripe's verification prompts. Automated hosted runs need sandbox credentials and a working listener. Test captures check delivery requests, not inbox deliverability. A failed run can leave a pending order or cart. Inspect them before rerunning. The workflow is defined in source and a remote green run requires GitHub Actions to be enabled.

## Notes for the next agent

Keep the fixed demo passwords local and never commit any operator-provided secret. The local SDK stub must never accept a real payment key. Do not fulfill orders from a browser return URL or mark a refund complete from the admin action. Both state changes depend on Stripe webhooks.
