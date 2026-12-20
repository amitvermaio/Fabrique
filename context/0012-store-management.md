# 0012 — Catalog, inventory and store management

- Date: 2026-12-20
- Author: Codex
- Commit: see git log for message
- Related: [Catalog](0006-catalog-and-products.md), [Pricing](0007-cart-and-pricing.md), [Account](0009-customer-account.md), [Owner panel](0010-owner-panel.md), [Payments](0011-admin-payments.md)

## What changed (summary)

The studio now covers products, inventory, customer accounts, delivery rates, coupons, reviews, Q&A, returns and store preferences. It uses the existing role-checked admin shell and payment workflow. The new pages are linked in the sidebar and command palette.

## Why

Owners need to publish merchandise without editing database rows, correct stock without overselling and handle customer requests with an audit trail. Fulfillment, refunds and tax breakdowns must remain consistent even if staff are editing the catalog at the same time.

## Details

### Database and permissions

- Applied the tested additive migration `supabase/migrations/20261220000700_store_management.sql` to the connected Supabase project. Existing products and orders were retained. The Supabase CLI regenerated src/types/database.ts. No new environment variables are needed.
- Products gained archived, seo_title, seo_description and model_url. An archive cannot be published. save_catalog accepts up to 100 product documents and persists the entire batch atomically with one audit entry per product. The private set_inventory helper locks the variant, checks the last update timestamp and counts units held for pending Stripe checkouts. It records signed stock_movements for opening stock and subsequent nonzero changes. Threshold changes alone do not move units.
- profiles.blocked applies only to customers. The proxy signs blocked sessions out, and server-side account, shopping and contribution paths check the flag. Restrictive policies limit access with existing tokens. An order insert trigger rejects a blocked account. staff_customers checks the role before returning account email, name, block state, date joined, order count and lifetime INR payments less successful refunds.
- manage_store checks the admin role, validates the operation and records it in audit_logs. It handles inventory, archive, block, moderation, return decisions, settings and staff reads or exports. The new store_settings singleton has admin-only RLS. store_info exposes only public contact fields, store name, currency and the included tax rate. The transactional reply address stays server-side.
- refund_requests.return_id links a staff refund to a return. A partial unique index permits only one active or succeeded refund per return. reserve_return_refund checks the return status, order, payment and item quantity times original unit price, then invokes the existing locked reservation. A success trigger closes the linked request. Prior paid orders retain their original stock and payment history.

### Screens and files

- src/app/admin/products, src/components/admin/ProductEditor.tsx and src/server/queries/catalogAdmin.ts provide searchable listings, draft creation at /admin/products/new, product editing, publish, archive and duplication. Duplicating opens an unsaved draft with unique slug and SKU suffixes, zero stock and the same media URLs. Existing variant IDs remain stable for order history. Set stock to zero to stop selling an existing option.
- /admin/products/media accepts a single file per authenticated same-origin POST. The editor queues multiple files. src/server/catalogMedia.ts uses Sharp to rotate, resize and encode WebP and validates the GLB 2.0 container and embedded resource references. src/server/catalogStorage.ts writes immutable random paths to the public fabrique-catalog bucket with service credentials. Users can move images in either direction, remove them or replace the 3D model. The first image is the storefront cover. next.config.ts and src/lib/catalogMedia.ts allow the configured bucket and existing Unsplash catalog assets. The storefront query, gallery and metadata now use the uploaded assets and optional SEO overrides, with existing reduced-motion and mobile fallbacks.
- /admin/products/export returns a private UTF-8 CSV. src/server/catalogCsv.ts uses csv-parse for quoted and multiline fields. Each variant occupies one row. Repeat product fields exactly, including the category UUID and pipe-separated ordered image URLs. For a new product clear id, version, variant_id and variant_version. Preserve IDs and timestamps for edits and include all existing variants. Add a reason when updating stock. Prices are rupees with up to two decimals. Import limits are 850 KB, 100 products and 100 variants per product.
- /admin/inventory lists all variants by stock with low and empty filters. Inline forms set the new physical count and alert threshold with a reason. The overview uses the same threshold for published stock alerts.
- /admin/customers and /admin/customers/[id] show registered customers, lifetime value and links to order history. Blocking requires confirmation. /admin/reviews prioritizes unpublished contributions. It supports showing and hiding reviews, questions and individual answers. /admin/reviews/[id]/photo validates staff access before returning private review evidence.
- /admin/returns shows requests with quantities, original line amounts, order links and private photo links. Staff can approve or reject a request, record receipt and start a Stripe test refund for approved or received requests. PaymentControls and the existing payments action now accept a return identifier.
- /admin/coupons and /admin/shipping use the existing PricingForm and settings actions for coupon creation, activation, discounts, limits, expiry, standard and express rates and the standard free-shipping threshold. /admin/settings manages store identity, public contact details, customer support and reply-to emails, the fixed INR checkout currency and the included merchandise tax rate.
- src/server/queries/management.ts, src/server/actions/management.ts and src/schemas/management.ts centralize admin reads, audited commands and Zod validation. Registry and ManageForm provide responsive filtering, pagination, confirmations, inline errors and success feedback.

## How it works (flow)

1. Staff authenticate through the existing proxy and server role checks. The server validates product data, converts decimal prices to paise and calls save_catalog. Updates use both product and variant versions. A stale edit, duplicate SKU, missing existing variant or attempt to consume reserved stock aborts the entire batch. Successful changes invalidate the catalog and studio views.
2. Stock changes feed the existing back-in-stock trigger. Return decisions feed the existing customer notification queue. A return refund uses the normal Stripe test confirmation and idempotency key. Only a successful provider event sets the linked return to refunded. Failed requests can be retried. Whole-order stock restoration is available only for the entire remaining payment. Record individual returned pieces through inventory when appropriate.
3. The owner enters a percentage with two decimal places. The server stores basis points and computes included tax as rounded discounted merchandise times basis points divided by 10,000 plus basis points in the denominator. Shipping is excluded. No extra tax is added. Cart and checkout show the breakdown. The orders.included_tax insert trigger freezes the amount at purchase for order detail, customer history and invoice PDF. Existing orders with no snapshot keep the previous additional-tax display. The configured reply address is used in confirmation, refund and account email delivery.

## How to test / verify

- Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Run pnpm e2e with E2E_PRODUCTION=1 after building. tests/management.test.ts covers CSV round trips, invalid inputs, catalog host checks, WebP conversion and GLB resource checks. Pricing and checkout tests cover inclusive tax and reply-to delivery. e2e/admin.spec.ts checks anonymous redirects on the management pages, media upload, private photo and export routes.
- Run supabase/tests/store_management.sql between BEGIN and ROLLBACK on a seeded project using one privileged connection. It exercises customer denial, staff access, stock movements, reservations, moderation, blocking, tax capture, returns, refund linkage and archiving.
- With an admin session create a draft with two variants. Add and reorder photos, publish and check the PDP. Duplicate it and check zero opening stock. Export, edit and import the CSV. Change the threshold and check low-stock filters. Block a test customer and confirm account denial, then unblock. Review a hidden contribution and complete a test return using the Stripe webhook. Change included tax and check the new quote and historical invoices.

## Known limitations / TODO

- Catalog uploads are public by URL even for drafts. Do not upload confidential images. Removing an association leaves the underlying object available for duplicates. Files are limited to 10 MiB each and 12 photos per product. Hosting request limits may be lower. GLB validation checks structure and resource references, not render quality.
- Blocking restricts the Fabrique account. It does not ban anonymous visits or guest purchases. Registered accounts alone contribute to customer lifetime value.
- Staff choose the amount after checking discounts and previous credits. A confirmed linked refund closes that request, including a partial payment refund. Review standalone refunds separately. Stripe and Resend provider credentials are required for external calls.
- List queries fetch records in batches and filter in server memory before rendering 20 per page. Move search and pagination into SQL for substantially larger catalogs. Split large imports to meet the documented limits.

## Notes for the next agent

Keep the private stock function and version checks on every inventory path. Keep media writes server-only and never expose pending review or return photos through the public catalog bucket. The initial included rate is zero until the owner configures it. Changing currency requires a coordinated pricing, shipping, Stripe and reporting migration.
