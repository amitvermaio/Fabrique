# 0011 — Payments, refunds and Stripe reconciliation

- Date: 2026-12-20
- Author: Codex
- Commit: see git log for message
- Related: [Stripe checkout](0008-stripe-checkout.md), [Customer account](0009-customer-account.md), [Owner panel](0010-owner-panel.md)

## What changed (summary)

The owner can inspect the Stripe test payment ledger, review payment failures and disputes, export filtered transactions, reconcile individual PaymentIntents and issue full or partial refunds. Both the ledger and the order detail page use the same confirmation dialog and server action. The order cancellation action remains separate.

## Why

A refund request can time out after Stripe accepts it, or reach the webhook before the browser receives a response. A durable reservation, a stable Stripe idempotency key and a unique provider refund ID keep retries from issuing a second refund. A database transaction applies confirmation, inventory changes and the mail queue together.

## Details

- **Migration** `supabase/migrations/20261220000600_admin_payments.sql` was tested before application and recorded on the connected project. It adds schema objects and policies without changing existing rows. The Supabase CLI regenerated src/types/database.ts.
- refund_requests stores a UUID primary key, payment and staff IDs, amount in paise, Stripe reason, inventory choice, timestamps, state and unique Stripe refund ID. A partial unique index allows only one reserved or submitted request per payment. The original refunds.stripe_refund uniqueness and stripe_events primary key protect the financial ledger.
- payment_checks holds the latest observation per payment, including the provider status, amount, refunded amount, currency, method, fee and its currency, dispute status and check time. record_payment_check ignores older observations and deduplicates charge or dispute events. refund_mail has one row per confirmed refund with a lease and sent timestamp.
- Staff-only SELECT policies protect all three tables. A new restrictive policy also protects the underlying refunds table. Customers see only the successful refund total for their own order through receipt_refunded. src/server/queries/account.ts and the account order page use that aggregate. The admin_payments view respects caller RLS and independently checks the admin role.
- src/app/admin/payments, AdminShell and PaymentControls add the ledger, failed/disputed and reconciliation views, order links and the shared dialog. src/server/queries/payments.ts applies date, PaymentIntent or full order ID, status and method filters in Postgres. /admin/payments/export streams all matching rows as a private CSV with UTC timestamps, integer amounts and explicit currencies. Unavailable fee and method fields stay blank.
- payment_summary reports INR gross captured payments and successful refunds by their respective record creation dates. Net is gross less refunds before processing fees. Period buttons select 7, 30 or 90 calendar days in India. Explicit dates override the range. Table filters other than dates do not change revenue totals. This differs from the overview which groups all adjustments by order creation.
- The existing proxy and adminSession protect pages, actions and exports. payment_audit records view, export, reconciliation, retry and resync activity. reserve_refund logs accepted requests with amount, reason and stock choice. Only service credentials can record provider observations, settle refunds and claim mail.
- No new environment variables. Stripe test credentials, webhook signing secret, Resend configuration and the protected scheduler are reused.

## How it works (flow)

1. An admin opens Refund, enters an INR amount up to the remaining balance, selects a Stripe reason and reviews the details. Whole-order stock restoration is optional only when refunding the entire remaining balance. Partial refunds carry no item-level evidence.
2. src/schemas/payments.ts parses decimal strings to integer paise. src/server/actions/payments.ts checks the current role, payment, dispute and remaining balance, then compares with Stripe in test mode. reserve_refund locks the payment, verifies the balance again and records the request.
3. src/server/refunds.ts builds the Stripe refund with the request UUID in metadata and the idempotency key. The response only marks the request submitted. A definite provider rejection marks it failed. An uncertain outcome retains the original reservation. Resync first. An identical retry is allowed for less than 23 hours with the same key.
4. The signed Stripe endpoint handles charge.refunded, refund.created, refund.updated, refund.failed and charge.refund.updated. src/server/webhook.ts validates test events and src/server/stripeEvents.ts loads the current Stripe refund list. apply_refund_event locks the associated checkout, order and payment, validates metadata and totals, then records pending, failed, cancelled or successful refunds. Only successful amounts count. Event replay, duplicate refund IDs and repeated mail claims are guarded independently.
5. A partial refund changes the payment status. Full settlement also marks the order refunded. The transaction calls restore_stock only when selected for a staff refund. External full refunds retain the existing automatic restoration behavior. Already restored orders cannot credit stock twice.
6. src/server/refundMail.ts sends the customer a test-mode receipt through Resend using the refund ID for idempotency. The protected POST /api/notifications/send retries unsent mail in batches of ten with five-minute leases within 24 hours.
7. src/server/paymentCheck.ts fetches the PaymentIntent, expanded charge, balance transaction and dispute when available. Charge updates and dispute events refresh this snapshot. Resync from Stripe refreshes it manually and replays matching provider events in chronological order through the same event processor. The comparison checks status, amount, currency and refunded balance. A snapshot cannot directly settle a payment.

## How to test / verify

- Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Run pnpm e2e against the build with E2E_PRODUCTION=1. tests/payments.test.ts covers decimal amounts, stale requests, dispute blocks, stock choice, idempotency, role checks, Stripe failures and comparison. tests/webhook.test.ts uses signed fixtures. e2e/admin.spec.ts checks redirects for the ledger and CSV.
- Run supabase/tests/admin_payments.sql in one privileged BEGIN / ROLLBACK session on a seeded project. It covers both roles, unique reservations, replay, partial and final refunds, stock opt-out and opt-in, email leases and customer privacy.
- With an existing admin and Stripe test checkout, subscribe the webhook to the refund and charge events above plus charge.dispute.created, charge.dispute.updated and charge.dispute.closed. Compare the filtered CSV and period cards, refund a small amount, wait for the webhook, then refund the remaining balance on the order page. Check stock, customer receipt, staff audit and test inbox. Resync twice and confirm one ledger entry per Stripe refund.

## Known limitations / TODO

- Reconciliation starts with recorded payments. It reads up to 500 recent matching event types across the Stripe account. Older differences or missing local payments require investigation and event redelivery. A reservation older than the safe retry window requires operator review. Disputes are read-only.
- Existing records are not backfilled. Fee and method populate on supported events or resync. The automated checks use signed fixtures and mocked provider calls. No real payment, refund or email is needed.
- Partial stock returns require an item-level returns workflow. The financial dialog never guesses which units to restock.

## Notes for the next agent

Keep the webhook RPC and provider API separate. Do not substitute browser data or a PaymentIntent snapshot for a provider event. Keep refund details out of customer-readable queries. Preserve the original request UUID for any retry and check the active reservation before taking manual recovery steps.
