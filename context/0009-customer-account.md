# 0009 — Customer account, invoices, returns and stock alerts

- Date: 2026-12-20
- Author: Codex
- Commit: see git log for message
- Related: [Supabase](0003-supabase-commerce.md), [Catalog](0006-catalog-and-products.md), [Cart](0007-cart-and-pricing.md), [Checkout](0008-stripe-checkout.md)

## What changed (summary)

The signed-in account now includes a profile, password change, address book, orders and tracking, invoice downloads, reorder, item-level return or refund requests, reviews, wishlist and notification preferences. A shopper can select an unavailable size and subscribe to the exact variant on a product page.

## Why

Customers need one place to follow orders and manage their details. Return requests need a record and evidence for staff review. Existing Stripe payment state, order snapshots, cart stock checks and Supabase ownership rules remain authoritative.

## Details

- Moved the former account placeholder from the split authentication screen into `src/app/(store)/account`. Login and password recovery retain their existing layout. The proxy still protects every /account route. The account layout verifies the user again. `src/server/queries/account.ts` scopes reads explicitly to the session owner even for users with broader admin permissions. Personal data is not cached in the public catalog.
- `src/components/account` contains responsive navigation, form feedback and order controls. /account edits full name and changes passwords. The email identifies the signed-in account and is read-only. The password action verifies current credentials using a separate non-persistent client, ends that temporary session and updates the original session. Passwordless users have the existing recovery link.
- /account/addresses creates, edits, deletes and selects a default address using the checkout address schema. The default_address RPC locks the caller’s addresses, checks ownership and updates the partial unique default safely. Checkout reads the same records. Edits never rewrite historical shipping snapshots.
- /account/orders lists owned orders. /account/orders/[id] reads line snapshots, status history, carrier details, refunds and return requests. Tracking links must be HTTPS. Pending checkouts link to the existing payment management page. The reorder command adds the original variant quantities to the current cart in one validated operation. If any size is unavailable or over the stock limit the whole addition fails. Current prices and the current bag’s discount rules apply. Reordering never submits payment.
- The GET /account/orders/[id]/invoice handler checks ownership and an existing succeeded, partially refunded or refunded payment before generating a private, non-cacheable attachment. `src/server/invoice.ts` uses pdf-lib, fontkit and the local Noto Sans Latin font to paginate original line amounts, delivery address, discount, shipping, tax and total. This is a test-mode purchase document. Refunds appear separately on the detail page.
- /account/reviews includes the customer’s approved and pending posts. /account/wishlist reuses the store’s synced Wishlist component, variant selection and move-to-cart action. /account/notifications lists the latest 30 updates, email preferences and stock subscriptions with removal controls. The preferences apply to optional email. In-app updates and purchase confirmations remain separate.
- `src/schemas/account.ts` validates forms. `src/server/actions/account.ts` resolves identity before profile, password, address, preference or subscription writes. `src/server/actions/returns.ts` rechecks a delivered order and selected quantities before uploading. The private GET /api/returns/[id]/[index] route accepts a return UUID and a zero-based photo index. It checks the order owner or administrator role and RLS before server-side storage access. Missing or unauthorized files return 404.

### Database

Applied `supabase/migrations/20261220000400_customer_account.sql` after rollback testing on the configured Supabase project. Regenerated `src/types/database.ts`.

| Object | Fields and access |
| --- | --- |
| profiles | delivery_alerts, return_alerts and stock_alerts are booleans. Existing self-update RLS and explicit column grants protect preferences. |
| orders | tracking_number and tracking_url are nullable. Existing read policies apply. Only trusted fulfillment code should populate tracking. |
| returns | request_kind distinguishes return and refund. photo_paths holds up to three private object paths. Existing status workflow and one non-rejected request per line remain in force. |
| fabrique-returns | Private WebP bucket. No public storage policies. The server generates names under the owner UUID. |
| stock_subscriptions | Unique user_id and variant_id, availability timestamp and audit timestamps. Users can read or delete their own records. subscribe_stock authenticates the caller and locks a published sold-out variant before creation or renewal. |
| account_notifications | user_id, topic, message, order or subscription link, timestamps, delivery lease and sent marker. Owner-only reads and trusted writes. Removing an alert also removes linked notices. |
| private.account_notice | Triggers create notices for processing, shipped and delivered orders, return status changes and the first zero-to-positive inventory transition for a waiting subscription. |
| request_returns | Service-only RPC. Locks the owned delivered order and inserts one row per selected item, or rolls back the entire selection on invalid quantity, duplicate request or mismatched photo prefix. |
| claim_account_mail | Service-only SQL function. Claims up to ten notices with five-minute leases, checking preferences, verified email and current availability. Claims are limited to the most recent 24 hours. |

## How it works (flow)

1. A customer opens an order and selects delivered items and quantities. They choose a return or refund, enter a reason and optionally select up to three JPG, PNG or WebP photos of 10 MB each.
2. `src/lib/returnUpload.ts` downsizes larger images before multipart submission. The server accepts at most 250 KB per image, limits decoded pixels, strips metadata and encodes WebP with Sharp. Failed submissions attempt to remove uploaded files. Staff get requested rows with the original order item IDs. The customer sees status and photo links. This does not issue refunds, update payments or restore inventory.
3. A customer selects a sold-out size and requests an alert. The subscription is idempotent. A restock marks it available and adds an in-app notification. A subsequent sell-out can be subscribed to again.
4. A scheduler can POST /api/notifications/send with an Authorization bearer token matching the new server-only CRON_SECRET. The worker in `src/server/accountMail.ts` calls claim_account_mail, sends via Resend using one idempotency key per notice and marks successful deliveries. Failed claims become eligible again after the lease. Configure RESEND_API_KEY and EMAIL_FROM and schedule the authenticated POST every five minutes. The endpoint does not expose recipient data.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Set E2E_PRODUCTION=1 and run pnpm e2e --workers=2. Unit tests exercise password verification, request validation and authorization, atomic reorders, email retries and PDF output. Browser tests check anonymous route, invoice, photo and worker access. Execute supabase/tests/account.sql after seeding within BEGIN and ROLLBACK on a test database. The fixture covers cross-user privacy, returned quantities, default addresses, stock transitions, alert preferences and duplicate leases.

For a manual signed-in check, edit the profile, save two addresses and confirm checkout selects the default. Open a paid delivered test order and download the invoice, try reordering, then submit an item with a photo and verify a second account cannot view it. Use a test variant with zero stock to check alert registration and the next restock.

## Known limitations / TODO

The existing one-open-request constraint covers the entire order line, including a request for only some units. Tracking depends on fulfillment data. Invoices embed a Latin subset and replace unsupported glyphs with question marks. The email endpoint requires deployment scheduling and provider credentials. No real customer emails were sent or real customer passwords changed during testing.

## Notes for the next agent

Keep the account history separate from guest confirmation cookies. Never accept a user ID or photo path from an account form. Keep evidence private and use the existing signed Stripe webhook for actual refund and stock changes. Do not send optional mail directly from a stock or payment transaction.
