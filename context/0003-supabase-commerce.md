Superseded by: [0004-storefront-home.md](0004-storefront-home.md) for homepage catalog integration

# 0003 — Supabase commerce database and authentication

- Date: 2026-12-18
- Author: Codex
- Commit: see git log for message
- Related: [Storefront scaffold](0002-storefront-scaffold.md)

## What changed (summary)

Applied three migrations and the demonstration catalog in a single transaction to the owner's configured Supabase project. Its public schema was empty before deployment. Recorded each migration in supabase_migrations.schema_migrations and refreshed PostgREST. Generated src/types/database.ts from the live public schema using Supabase CLI. The storefront account icon now enters the authentication flow.

## Why

The store needs a single trusted source for inventory, prices, authorization and customer history before implementing checkout. The database enforces access even for direct Data API calls.

## Details

### Schema and access

[20261218000100_commerce.sql](../supabase/migrations/20261218000100_commerce.sql) defines tables, constraints, indexes, timestamps and baseline grants. [20261218000200_access.sql](../supabase/migrations/20261218000200_access.sql) adds signup and role checks, explicit grants and RLS policies. [20261218000300_transactions.sql](../supabase/migrations/20261218000300_transactions.sql) adds search and order operations.

All 27 tables have RLS, created_at and updated_at. The private.touch_row trigger refreshes updated_at before updates. IDs are generated UUID primary keys except profiles.id (Auth UUID) and stripe_events.id (Stripe event text). Foreign keys and unique indexes support joins. Prices and totals use integer minor units. Three-letter uppercase currency codes travel with amounts. Composite foreign keys require order lines, payments and refunds to share their parent's currency.

Unless listed below, anonymous access and customer writes are denied. Each admin policy checks private.is_admin(), a stable security-definer lookup of auth.uid() in profiles with a fixed search path. Admins can read all rows. Additional admin permissions appear below. The server-only service role can bypass RLS for authorized work. Server code must still check identity, permissions and inputs. Ordinary admins have no direct payment, stock or role mutation privileges.

| Table | Column groups and invariants | Access in addition to admin reads |
| --- | --- | --- |
| profiles | id, customer/admin role, full_name, avatar_url | Owners read their row and update only name and avatar. The role requires trusted server access. |
| addresses | user_id, recipient, line1/line2, city, region, postal_code, two-letter country, phone, is_default | Owner CRUD. A partial unique index permits one default per owner. |
| categories | name, unique slug, optional parent_id | Public read. Admin CRUD. |
| products | category_id, slug, name, description, brand, published, generated search_document | Public read of published rows. Admin CRUD. |
| product_variants | product_id, size, color, unique sku, positive price, higher optional compare_at_price, currency, nonnegative stock | Public read through published product. Trusted server writes. Each product/size/color tuple is unique. |
| product_images | product_id, HTTPS url, alt, nonnegative position per product | Public read through published product. Admin CRUD. |
| collections | unique slug, name, description | Public read. Admin CRUD. |
| collection_products | unique collection_id and product_id pair | Public read through published product. Admin CRUD. |
| wishlists | unique user_id and product_id pair | Owner CRUD. |
| carts | unique user_id | Owner CRUD, one cart per user. |
| cart_items | cart_id, variant_id, quantity from 1 to 99 | Owner CRUD via cart, visible variant required for writes. One line per variant per cart. |
| coupons | unique uppercase code, either percent_off or amount_off, currency, minimum, starts_at, ends_at, active | Admin CRUD. Server validates codes without disclosing the coupon list. |
| shipping_methods | code, name, price, currency, min_days, max_days, active | Public reads active methods. Admin CRUD. |
| orders | nullable user_id for guests, email, shipping_address JSON snapshot, shipping_method_id, coupon_id, status, currency, subtotal, discount, shipping, tax, generated total, stock_state | Customer reads own orders. Only server writes. Guest rows require server verification. |
| order_items | order_id, variant_id, product_name, sku, size, color, price, quantity, currency snapshot | Read through owned order. Server writes. |
| order_status_history | order_id and status with timestamps | Read through owned order. private.record_status appends initial and changed statuses. |
| payments | order_id, unique stripe_payment_intent, amount, currency, status | Read through owned order. Trusted webhook writes. |
| refunds | payment_id, unique stripe_refund, amount, currency, reason, status | Read via visible payment. Trusted webhook writes. |
| reviews | product_id, nullable user_id, display_name, rating 1–5, body, approved, verified_purchase | Public approved reviews on published products. Authors read pending, submit and delete their own. Admins approve or delete. Only server can verify purchases. |
| review_helpful_votes | unique review_id and user_id pair | Owners read and delete their votes and insert votes on approved visible reviews. |
| questions | product_id, user_id, body, approved | Public approved questions on published products. Authors read, submit and delete their own. Admins approve or delete. |
| answers | question_id, user_id, body, approved | Public approved answers to visible approved questions. Authors read, submit and delete their own. Admins approve or delete. |
| returns | order_item_id, reason, quantity, status | Owners read through order lines and request up to purchased quantity after delivery. One non-rejected request per line. Admins update status. |
| stock_movements | variant_id, optional order_id, signed nonzero delta, reason | Server writes. Unique sale or restoration per order and variant. |
| audit_logs | optional actor_id, action, entity, entity_id, JSON details | Server writes. Future privileged actions must explicitly insert their audit records. |
| stripe_events | unique Stripe id, event_type, processed_at | Server writes. Rejects duplicate event IDs. |
| newsletter_subscribers | case-insensitive unique email, unsubscribed_at | Server writes. No public enumeration or direct anonymous inserts. |

### Functions and lifecycle

- private.create_profile runs after auth.users insertion, copies at most 120 characters of full_name and ignores role metadata. Existing users are backfilled. The authenticated role can check only its own admin status with private.is_admin.
- search_products(term) is an invoker-rights catalog query accessible to anonymous and authenticated callers. It returns up to 50 published matches for 2–100 characters using an English weighted GIN document and pg_trgm name similarity. Separate indexes support published products, available prices, order status and history.
- place_order(p_user_id, p_email, p_address, p_shipping_method, p_items, p_coupon) is service-only. Pass the verified user UUID or SQL null for guests, contact email, JSON address with recipient, line1, city, postal_code and country, shipping UUID, 1–100 JSON lines of variant_id and quantity, and optional code. Returns a pending order UUID. Prices, titles, SKU and shipping come from locked rows. Invalid, unavailable, duplicate and mixed-currency lines fail the transaction. Percentage discounts round down, fixed discounts are capped at subtotal. Demo prices include tax, so additional tax is zero.
- decrement_stock(p_order) and restore_stock(p_order) are service-only and return booleans. private.adjust_order locks the order then updates variants in UUID order. It records deltas and changes stock_state atomically. A paid order moves from untouched to debited. Only cancellation or full refund permits debited to restored. Retries without work return false. Invalid states, missing rows or insufficient stock raise errors. No stock is reserved at pending checkout.
- The order_state values are pending, paid, processing, shipped, delivered, cancelled, refunded and return_requested. The status history trigger records changes. A future webhook must verify Stripe signatures and commit the event ID, payment state, order status and stock RPC together in one database transaction. Separate REST calls do not share a transaction. Do not restore a whole order for a partial refund.

### Application

- src/lib/supabase contains typed browser, SSR server, middleware and isolated service clients. src/proxy.ts refreshes cookies and forwards cache controls. It verifies claims for protected paths and checks admin role with src/server/queries/admin.ts. Every future admin mutation also needs its own server check.
- src/schemas/auth.ts validates modes, email, password and callback data. src/server/actions/auth.ts handles login, registration, magic links, Google, recovery, password updates and sign-out. src/components/shared/AuthForm.tsx uses React Hook Form, Zod, inline feedback and Sonner.
- src/app/(account) supplies /login, /register, /forgot-password, /reset-password and /account. src/app/auth/callback/route.ts exchanges PKCE codes and redirects only to fixed local destinations. The header links to /account. Signed-out users go to /login.
- No new application environment keys. Set NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY and server-only SUPABASE_SERVICE_ROLE_KEY. Keep database credentials out of application code, logs, generated files and Git.

## How it works (flow)

A form submits to a validated server action. Password sign-in creates a session immediately. Email confirmation, magic links, recovery and OAuth return to /auth/callback in the originating browser. Recovery uses the flow=reset query to open /reset-password. The proxy refreshes tokens. The account page verifies the user again and supports sign-out. Magic links do not create new users.

## How to test / verify

1. Run pnpm install --frozen-lockfile and pnpm dev. Configure the site URL and allowlist /auth/callback and /auth/callback?flow=reset at the exact development and production origins in Supabase Auth. For Google, configure an OAuth web client with the Supabase provider callback and enable Google in Supabase. Test with a controlled inbox.
2. For a fresh disposable stack with Docker, run pnpm exec supabase start. Apply the migrations in timestamp order and seed once. The CLI uses supabase/config.jsonc. Run psql against the local database with -v ON_ERROR_STOP=1 -f supabase/tests/commerce.sql. Tests use transaction rollback. Never reset the hosted database.
3. Run pnpm exec supabase gen types typescript --schema public against the local stack after schema changes. Save stdout to src/types/database.ts, format with Prettier and commit. The current types came from the verified hosted schema.
4. Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Run pnpm e2e for desktop and mobile. If another development server is running, set E2E_PRODUCTION=1 after building to run Playwright against a separate production server.

## Known limitations / TODO

The configured project had email enabled and Google disabled. No OAuth secret was supplied. Real email delivery and Google consent require provider setup and a controlled account. The local Supabase image download did not finish. SQL ran on isolated PostgreSQL with a minimal auth fixture and was verified again on hosted Supabase in a rollback transaction. The seed includes 40 products, 150 size variants, four categories, three collections, 12 illustrative reviews, two coupons and two shipping methods. Unsplash URLs are placeholders. INR paise, shipping fees and inclusive pricing are demo assumptions. Confirm tax and fulfillment rules before accepting live payments. Stripe handlers, inventory adjustments, moderation screens and storefront catalog integration remain future work.

## Notes for the next agent

Keep private helpers outside exposed API schemas. Preserve migration history. Add a new migration for changes. The owner approved deploying this schema and seed to the configured project. Do not repeat the deployment or commit .env, CLI state or credentials.
