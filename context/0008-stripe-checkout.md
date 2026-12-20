# 0008 — Stripe test checkout and payment fulfillment

- Date: 2026-12-20
- Author: Codex
- Commit: see git log for message
- Related: [Supabase commerce](0003-supabase-commerce.md), [Buy now](0006-catalog-and-products.md), [Cart and pricing](0007-cart-and-pricing.md)

## What changed (summary)

The cart and direct Buy Now now enter /checkout. The shopper can continue as a guest, sign in, select a saved Indian address or enter one, change delivery and apply a coupon. Hosted Stripe Checkout handles card entry in test mode. Orders, payments, reservations, refunds and confirmation emails are tied to the pending order created before redirect.

## Why

Hosted Checkout provides a separate card and authentication flow without application code collecting card details. The server supplies one final INR amount using the existing pricing rules. This avoids rounding differences when splitting a capped order-level discount across multiple lines. The Fabrique review and order pages show the itemized amounts. Card-only eligibility keeps delayed payment methods out of the reservation flow. There is no client Stripe SDK or publishable key requirement for the redirect.

## Details

- `src/components/store/Checkout.tsx` and ShippingFields use react-hook-form, the Zod resolver and shared `src/schemas/checkout.ts`. /checkout uses cart quantities. A validated variant query selects a single unit and leaves the cart intact. The signed-in profile and addresses come from the current session under RLS. Saving a new address is opt-in. Guest addresses only appear on the order. The full cart and drawer both link to checkout.
- `src/server/queries/checkout.ts` and `src/server/actions/checkout.ts` provide preview and beginCheckout. The preview accepts quantities by variant UUID, delivery method, optional code and direct purchase flag. Signed-in cart quantities must match the account snapshot. The action also validates the address, current session, guest cart token and contact information. The verified account email takes precedence. It recalculates from public inventory, active shipping and server-only coupon reads before reserving. The extracted promotion query also serves the cart. Action results contain either the preview or hosted URL on success and a safe message on failure.
- `src/server/stripe.ts` rejects non-test secret keys. `src/server/session.ts` builds the Checkout Session with the order UUID and an independent attempt key in both Session and PaymentIntent metadata. The Stripe request uses an order-specific idempotency key. The session amount, currency and test mode must agree before binding the session ID and exposing its URL.
- `supabase/migrations/20261220000300_stripe_checkout.sql` was transaction-tested and applied to the configured Supabase project. Supabase types were regenerated. checkout_attempts is a service-only RLS table keyed by order_id. It holds the hosted session and intent IDs, creation and expiry times, private guest access token, attempt key, cart scope and guest revision token, plus confirmation queue, lease and sent timestamps. It has no public policies. The four new RPCs are executable by the service role only.
- reserve_checkout locks variant rows by UUID, counts lines on pending attempts, calls place_order and verifies the recomputed order total before inserting an attempt. Order lines are the reservation. No stock movement occurs on creation. abort_checkout cancels an unbound setup failure. The next reservation also cancels unbound attempts older than five minutes. A bound session remains reserved until a verified payment or expiry event resolves it.
- POST /api/webhooks/stripe bypasses the session proxy. `src/server/webhook.ts` verifies the original request body with the Stripe SDK, checks test mode, parses signed objects with Zod and ignores unrelated events. Missing or invalid signatures with configured credentials return 400. Missing configuration and retryable processing failures return 503. Successfully handled or unrelated events return 200. `src/server/stripeEvents.ts` fetches successful Stripe refunds, falling back to PaymentIntent metadata if the charge lacks order metadata.
- process_stripe_event stores the event ID in stripe_events inside the same transaction as fulfillment. An exception rolls back the event ID too. The attempt and order locks serialize different events for the same order. Session ID when present, attempt key, intent, amount and currency must agree. The existing order trigger records status changes. The stock RPCs guard against repeat sale and restore movements.
- `src/server/confirmation.ts` uses claim_confirmation to lock delivery for two minutes. Resend receives the order reference, item list and total with a stable per-order idempotency key. A provider failure releases the lease and returns a retryable webhook response. On retry, event deduplication skips financial changes and the still-pending email can be sent again. A recorded delivery skips future sends. Monitor unsent mail_queued_at rows if retries are exhausted.
- /order/success?order=UUID and /order/[id] use OrderDetails, OrderStatus and the server-only orders query. An authenticated owner or the same guest browser with a matching order-specific HttpOnly SameSite=Lax cookie is required. Cookies last seven days and use Secure on HTTPS. URLs contain no guest secret. The return page polls the database for up to one minute with manual refresh. Resume and cancellation call manageSession only after the same ownership check. Neither the return URL nor the cancel URL changes financial state.
- Existing environment names are NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, RESEND_API_KEY and EMAIL_FROM. Keep provider secrets server-side. Missing Stripe configuration stops checkout before reservation. Missing Resend configuration leaves the email queued.

## How it works (flow)

```text
Cart or Buy Now
  -> /checkout -> validate address and shipping -> preview using priceCart
  -> beginCheckout -> verify session and recompute prices, coupon and availability
  -> reserve_checkout transaction
       lock variants -> subtract pending holds from available capacity
       -> place_order -> snapshot lines and address -> pending history
       -> check total -> create checkout_attempts -> commit
  -> create hosted test Session with order and attempt metadata
       setup fails before binding -> abort_checkout -> release hold
       setup succeeds -> persist Session ID -> redirect to Stripe
          | browser returns -> /order/success -> read and poll only
          | shopper goes back -> /order/[id] -> resume or request expiration
          | abandoned for 32 minutes -> Stripe expires Session
          v
  POST /api/webhooks/stripe -> raw signature verification -> test event validation
    -> process_stripe_event transaction -> insert event ID -> lock attempt and order
        duplicate ID -> no repeat financial writes
        payment_intent.payment_failed -> failed payment, keep retryable Session
        checkout.session.expired -> cancel pending order, release hold and coupon use
        checkout.session.completed (paid) OR payment_intent.succeeded
          -> check order and amount -> one succeeded payment -> paid history
          -> decrement_stock -> stock movement -> remove purchased cart quantities
          -> queue confirmation -> commit
          -> claim_confirmation -> Resend -> record delivery
          -> guest browser next sync clears only the matching purchased bag
        charge.refunded -> reconcile successful refund IDs and cumulative amount
          partial -> payment partially_refunded, no whole-order stock change
          full -> payment and order refunded -> history -> restore_stock once
    -> database failure or out-of-order refund without payment -> retry via Stripe
```

## How to test / verify

1. Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Set E2E_PRODUCTION=1 and run pnpm e2e --workers=2. Tests include signed event fixtures, tamper rejection, both success events, mocked Stripe and Resend calls, address validation, delivery, coupon and return-page checks.
2. Run supabase/tests/stripe_checkout.sql against a seeded test schema inside BEGIN and ROLLBACK. The fixtures check reservation contention, expiry, setup failure, retryable decline, wrong totals, repeated payment signals, cart and history, a single mail claim and partial/full refunds.
3. For a provider smoke test set local test credentials and the correct site origin, run pnpm dev and run `stripe listen --forward-to localhost:3000/api/webhooks/stripe`. Use the listener signing secret for local forwarding. Restart Next after environment changes. Subscribe to checkout.session.completed, checkout.session.expired, payment_intent.succeeded, payment_intent.payment_failed and charge.refunded. Configure a verified Resend sender and a controlled recipient.
4. Start with a real Fabrique checkout in test mode so metadata matches. Exercise decline then retry, cancellation, a successful card, webhook replay and partial then full test refunds. Verify history, payments, refunds, stock_movements, stripe_events and email timestamps. Generic Stripe fixtures with no order metadata are ignored.

## Known limitations / TODO

No real provider requests were made in this implementation run. Stripe and Resend credentials were empty. The automated path uses signed fixtures, provider mocks and rollback-only database tests. The store is INR and India only. Pending holds are enforced at checkout, while product pages display physical stock. A declined attempt can still succeed in the same session. A missing expiry webhook requires redelivery to release a bound hold safely. Guest bag cleanup requires the original browser and an unchanged guest token. A different bag is left intact. A guest without that browser cannot reopen order details by UUID.

## Notes for the next agent

Do not mark orders paid from a redirect or expire bound holds solely by the local clock. Stripe can deliver success and expiry signals late. Replay failed signed events through Stripe and investigate amount, intent or session mismatches before manual reconciliation. The email queue relies on webhook retry, with no separate background worker. For long outages reconcile with Resend before replaying an uncertain send outside the provider idempotency window. Keep the existing tax-inclusive pricing and after-discount free shipping logic aligned with place_order.
