# 0013 — Marketplace discovery and customer care

- Date: 2026-12-21
- Author: Codex
- Commit: see git log for message
- Related: [Catalog](0006-catalog-and-products.md), [Cart](0007-cart-and-pricing.md), [Account](0009-customer-account.md), [Management](0012-store-management.md)

## What changed (summary)

Home adapts to saved and recently viewed products. Product pages show evidence from paid orders, shipping estimates and availability. Customers can compare four products, manage optional history, contact the store and choose whether to receive bag reminders. The storefront has public help pages, crawl metadata and scheduled email delivery.

## Why

Shoppers need reliable ways to compare fit, availability and delivery. Purchase claims should reflect actual transactions. Email reminders require consent, deduplication and a check that the customer still needs the message.

## Details

- `src/lib/discovery.ts`, `src/server/queries/discovery.ts` and `RecentProducts` combine published catalog data with either aggregate purchase counts or local preferences. Catalog queries use short caching and the catalog tag. The browser weights matches by category, collection and brand within category. Wishlist matches count triple. Already selected signals and sold-out suggestions are excluded.
- `src/store/discovery.ts`, `CookiePreferences` and `Suggestions` keep up to eight recent product IDs and optional search history locally when allowed. Essentials only removes saved history. Search suggestions can use in-memory history during a visit. Reopen preferences in the footer. Explicit compare choices use session storage per tab. `CompareToggle` on product cards and the purchase panel opens /compare for side-by-side details and removal.
- `ProductCard` and `BuyBox` surface quantities of one to three at product and selected variant level respectively. `src/lib/delivery.ts` uses Indian calendar dates and skips weekends. Home and product pages use configured standard shipping rules. The cart and checkout still price orders on the server after discounts.
- `supabase/migrations/20261220000800_marketplace.sql` was tested in a rollback transaction and applied to connected Supabase. Regenerated `src/types/database.ts`. The service-only purchase_pairs(source_id) returns product IDs and aggregate counts. It deduplicates variants per order, includes paid, processing, shipped and delivered orders with successful or partially refunded payments and excludes unpublished targets. Guests contribute to same-order counts. Registered buyers can match across orders. Two distinct orders qualify a pair for Frequently bought together (up to four). Customers also bought shows up to eight other matches. Shelves with no evidence stay hidden.
- New profiles.cart_alerts defaults off with the existing profile ownership rules. The account notification form and Zod action save it. RLS on market_mail permits service access only. Rows contain kind, subscriber, cart and revision or order and stage, claim expiry, delivery and creation/update times. Unique keys prevent duplicate jobs. The private market_notice trigger queues new subscribers and guest order changes, and adds paid cancellations for account customers to account_notifications.
- Contact submissions use `src/server/actions/contact.ts` and `src/schemas/contact.ts` for validation, a honeypot and a three-per-email hourly check. Service writes store name, email, body and timestamps in contact_messages. RLS restricts reads to staff. The /admin/messages page uses the admin guard and contact_inbox(), which checks the role and audits access. Staff reply via their mail client.
- Store routes /privacy, /terms, /shipping, /returns, /contact, /faq and /size-guide use shared Help presentation and footer links. Shipping reads configured methods. `src/lib/seo.ts`, listing metadata and JsonLd provide canonicals and structured data for the store, listings, products and FAQ. `src/app/sitemap.ts` lists public catalog and help URLs. robots.ts excludes private surfaces while permitting product images. opengraph-image.tsx renders a branded preview from public/coast.png. Root and store error and missing-page boundaries provide recovery links.

## How it works (flow)

1. A newsletter signup inserts a subscriber. The trigger queues one welcome. `src/server/marketMail.ts` checks WELCOME10 dates and usage for that recipient before including its current offer. Duplicate signups do not reactivate an unsubscribe. /unsubscribe validates the subscriber UUID and requires confirmation before recording unsubscribed_at.
2. Every quarter hour `.github/workflows/notifications.yml` calls POST /api/notifications/send over HTTPS with the existing bearer secret. Set repository variable SITE_URL and repository secret CRON_SECRET matching the deployment. The job skips when SITE_URL is unset. The app also needs NEXT_PUBLIC_SITE_URL, RESEND_API_KEY, EMAIL_FROM and its existing Supabase credentials. No new application secrets.
3. The service-only claim_market_mail() adds reminders for opted-in accounts with nonempty carts idle for 2–24 hours, with a seven-day cooldown per cart. Claims recheck the cart revision, confirmed email, block status, consent, published stock and absence of a newer noncancelled checkout. Cart links lead to /cart and preferences to /account/notifications.
4. Guest processing, delivered and paid cancellation emails require a matching current stage. Existing confirmation, shipment, account update and refund paths continue. The worker claims up to 20 marketplace jobs less than a day old, skips locked rows, leases for five minutes and uses a stable Resend idempotency key. Success writes sent_at. Failed jobs can retry after the lease.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Set E2E_PRODUCTION to 1 and run pnpm e2e. See tests/marketplace.test.ts and e2e/marketplace.spec.ts for matching, limits, mail, delivery, history and public URLs. Run supabase/tests/marketplace.sql inside BEGIN and ROLLBACK only. In staging use controlled inboxes for a fresh signup, unsubscribe and opted-in idle cart. Trigger the workflow manually twice and verify a single delivery per job. Submit a support enquiry and check staff access.

## Known limitations / TODO

Actual mail requires deployment configuration. No real messages were sent during implementation. Check sender verification and schedule before launch. The legal copy describes the demo and needs owner review before live sales. Dates exclude weekends only and do not model carrier holidays. The contact throttle is best effort across concurrent requests. Sparse order history can leave both purchase shelves empty.

## Notes for the next agent

Never expose the mail claim function, subscriber identifiers or raw order history to public clients. Treat unsubscribe links as sensitive. Keep the configured site origin aligned with the deployment for email, sitemap and social previews. Review expired or repeatedly failing jobs operationally before replaying anything.
