# 0007 — Cart, wishlist and server pricing

- Date: 2026-12-20
- Author: Codex
- Commit: see git log for message
- Related: [Commerce](0003-supabase-commerce.md), [Storefront](0004-storefront-home.md), [Product pages](0006-catalog-and-products.md)

## What changed (summary)

The drawer and /cart share cart lines, quantity controls, save for later, shipping progress, delivery options, coupon entry and a server-priced summary. The wishlist drawer and /wishlist let shoppers choose a variant and move it into their bag. Signed-in users have a database-backed cart and wishlist. /admin/settings manages delivery rates and coupons.

## Why

Guests can browse before logging in without losing their selections. Product cards, the product page and both shopping views now send changes through the same stock checks. The cart and the order transaction use matching minor-unit rules and database settings.

## Details

- `src/components/shared/ShoppingSync.tsx` runs under Suspense in Providers and refreshes Zustand on navigation, authentication events, guest storage changes and tab return. `src/store/shopping.ts` queues changes, isolates sessions and reads existing guest storage under fabrique-shopping-v1. Account state stays out of local storage. ShopPanel, ProductCard, BuyBox and Header use the shared store. `src/components/store/Cart.tsx` implements the drawer and full-page views with empty, loading and retry states.
- `src/schemas/cart.ts` validates actions and snapshots. `src/server/actions/shopping.ts` authenticates with Supabase, resolves catalog rows using public RLS and returns a typed result with basket, availability, delivery rates and quote. `src/server/cart.ts` handles quantity, guest merge, save, restore, coupon and wishlist transitions. Limits are 99 units per line, 100 active and 100 deferred variants, and 250 wishlist products.
- Applied `supabase/migrations/20261220000200_cart_pricing.sql` to the configured project and regenerated `src/types/database.ts`. Carts gain revision, later (variant to quantity JSON), coupon_code and method. Cart items remain normalized. cart_merges records unique mutation tokens with cart ID and creation time. RLS is enabled without customer policies on tokens. Existing owner reads remain. Direct authenticated writes to carts, cart_items and wishlists are revoked. Service-only read_shopping and write_shopping use the server-verified owner. A write locks the cart, checks the expected revision, records the token and replaces the account snapshot atomically. A stale revision retries against fresh data.
- Shipping methods gain free_from for standard delivery. Coupons gain optional usage_limit, per_customer_limit (default one) and max_discount (default ₹500 for percentage offers). A constraint limits percentages to 70. coupon_usage counts orders excluding cancelled and refunded, matching customer ID or normalized email. place_order locks the coupon and repeats usage and pricing checks before inserting the order. Applying an offer to a bag never consumes a use.
- `src/app/admin/settings`, `src/components/admin/PricingForm.tsx`, `src/schemas/pricing.ts` and the settings queries and action handle INR rate changes and coupon creation, editing and deactivation. The proxy protects the route. Every read and mutation checks the current profile role again and uses the authenticated database client with RLS. A private trigger records pricing inserts and edits in audit_logs. Saving refreshes the catalog tag. No new environment variables or webhooks.
- `supabase/seed.sql` sets WELCOME10 at 10% from ₹999 capped at ₹300, FABRIQUE20 at 20% from ₹2,499 capped at ₹750, and FLAT200 at ₹200 off from ₹1,499. All default to one use per customer and no global limit or expiry unless configured. The migration preserves unrelated existing coupons. The homepage displays the current WELCOME10 cap.

## How it works (flow)

1. The shopper sends a command and selection IDs. For guests the browser also supplies validated quantities and the saved code. On login matching quantities are added, wishlist products deduplicated and the account coupon takes precedence. The saved guest token prevents double merges. Guest storage is cleared only following success.
2. Read published variants and current stock. Clamp stale counts on refresh, move sold-out lines to saved items and reject increases above availability. Moving a wishlist item verifies that the selected variant belongs to the product. Only a successful move removes the heart.
3. `src/server/pricing.ts` multiplies each server price by quantity and sums in paise. Reject mixed currencies, invalid counts and amounts outside PostgreSQL integer range. Validate one active coupon against currency, start, exclusive expiry, usage and the pre-discount subtotal. Floor percentage discounts to whole paise, apply the percentage cap and bound every discount by subtotal. Invalidated coupons drop out with feedback.
4. Compare subtotal minus discount to the configured free standard threshold. At ₹1,999 or above standard is free, otherwise ₹99. Express always costs its flat rate, initially ₹199. Prices include tax, so additional tax is zero. Total equals subtotal minus discount plus delivery plus additional tax. Empty bags incur no delivery fee. The existing single-item Buy Now review also uses this service.
5. The server returns line amounts, totals and remaining spend. The browser renders the quote. Future checkout must call place_order with a verified identity and email, variant IDs, quantities, shipping method and a single optional code. Never submit displayed totals as payment authority.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Set E2E_PRODUCTION=1 and run pnpm e2e --workers=2. Pricing and shopping unit tests cover boundary values, malformed inputs, stock, caps, retries and session changes. Browser tests cover the drawer, wishlist transfer, FABRIQUE20, express, removal, saved items and anonymous admin protection. Run supabase/tests/cart_pricing.sql after seeding inside BEGIN and ROLLBACK. Its temporary fixtures exercise atomic writes, order totals, both usage limits, admin changes and audit entries. The original local commerce test now expects ₹4,698 for two Oxford shirts with WELCOME10.

## Known limitations / TODO

A guest without an email sees a provisional discount. Per-customer eligibility is rechecked on login and enforced by email at order creation. Pending orders count toward limits until cancelled or refunded. The existing Buy Now preview still stops before payment. Cart sync refreshes on interaction and navigation without a realtime subscription. Guest storage is device-specific.

## Notes for the next agent

Keep priceCart and place_order aligned. No stock is reserved by a cart. Keep inventory changes in the verified payment flow. Existing accounts with saved items can be checked by adding a guest item, signing in, revisiting the bag from another browser and confirming the quantities survive reload without duplicating.
