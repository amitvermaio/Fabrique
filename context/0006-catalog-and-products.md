# 0006 — Catalog, search and product details

- Date: 2026-12-20
- Author: Codex
- Commit: see git log for message
- Related: [Commerce](0003-supabase-commerce.md), [Home](0004-storefront-home.md), [Photography](0005-catalog-images-performance.md)

## What changed (summary)

The store now has shareable catalog and search URLs, product detail pages, a direct order review and moderated customer contributions. The shop panel lives in the store layout so search, saved pieces and the cart work across routes.

## Why

A shopper can narrow the entire catalog, open a product, check a specific size and return to the same results. Public catalog caching stays separate from user votes and fresh availability checks.

## Details

- Routes in `src/app/(store)` serve `/shop`, `/category/[slug]`, `/collections/[slug]` and `/search`. Listing and ListingControls share the desktop form, mobile drawer, removable chips and pagination. The store loading and missing pages provide fallbacks alongside the existing retry boundary.
- `src/server/queries/home.ts` fetches public product data in batches of 500 under the home and catalog tags. `src/schemas/catalog.ts` and `src/lib/listing.ts` validate URL fields and apply size, color, brand, min, max, rating and stock on the server. Repeat a facet for alternatives. Prices are INR strings converted to paise. One variant must satisfy all variant conditions. Sort accepts featured, newest, price-low, price-high or rating. Page numbers start at one with 12 pieces per page.
- `supabase/migrations/20261220000100_catalog_interactions.sql` was tested in a rolled-back transaction and applied to the connected project. Types were regenerated in `src/types/database.ts`. The public invoker RPC catalog_matches ranks published products by full-text, substring and trigram matches. GET /api/search?q= returns up to six hits. Suggestions waits 250 ms, aborts stale requests and keeps six searches on this device.
- `/product/[slug]` combines Gallery, BuyBox, Community, related pieces and RecentProducts. It includes canonical and Open Graph tags and escaped Product JSON-LD. GET /api/product-image/[slug] crops one seeded image from its trusted sheet using Sharp. Gallery uses ordered product_images and supports zoom. Add a compressed file at `public/models/<slug>.glb` to enable the optional viewer. Desktop WebGL2 capability, motion preference and core count gate the lazy R3F and Drei bundle. The viewer renders on demand with capped pixel ratio. Missing models and viewer errors leave photos available.
- GET /api/stock/[id] returns current public variant prices and counts without caching. BuyBox polls visible tabs every 30 seconds and checks on return and before purchase. Delivery uses active shipping method windows plus illustrative PIN zones in `src/lib/delivery.ts`.
- `src/server/queries/community.ts` reads approved reviews and questions with answers under anonymous RLS. The public review_vote_counts RPC aggregates helpful votes only for approved published reviews. The logged-in client separately retrieves the shopper’s own votes. Partial indexes cover publication dates. A private verify_purchase trigger checks the reviewer’s paid, processing, shipped or delivered order lines on submission and moderation.
- `src/server/actions/community.ts` validates FormData via `src/schemas/community.ts`, authenticates the user and checks public parents. Review submissions take product ID, display name, rating, body and an optional image. Questions and answers take parent ID and body. Helpful votes take review ID and add/remove. The action returns a typed success message or error. Existing RLS applies to ordinary submissions. Only the server attaches reviews.photo_path after re-encoding a JPEG, PNG or WebP (750 KB input, 24 MP maximum) into the private fabrique-reviews bucket. GET /api/reviews/[id]/photo checks public visibility before service-role download. No client storage grants were added.
- No new environment variables or webhooks. Keep NEXT_PUBLIC_SITE_URL accurate for metadata and SUPABASE_SERVICE_ROLE_KEY server-only.

## How it works (flow)

1. A URL selects a group or ranked search matches. Server filters and sorts run before slicing. The first matching variant supplies the card price.
2. Opening a piece records its ID locally. The buyer selects colour and size, then checks the PIN or current stock. A changed price requires confirmation by clicking again.
3. Add to cart updates device storage. Buy now opens /checkout?variant= for one item without altering the cart. The server reads current availability, item price and shipping from Supabase. No inventory or payment state changes here.
4. Signed-in posts await moderation. Approved reviews contribute to the histogram, ratings and sorting. Voting refreshes the current page.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Set E2E_PRODUCTION=1 and run pnpm e2e --workers=2. The seeded catalog tests cover filters, category and collection navigation, oxfrd typo recovery, zoom, reviews, PIN delivery, size, cart and direct review. Run supabase/tests/catalog_interactions.sql inside a transaction after seeding and roll it back. For a manual moderation check, submit with a test account and confirm a guest cannot see the post or photo until approved.

## Known limitations / TODO

The current seed has one image and one colour per piece, no models and no approved customer photos. Measurements and PIN zones are illustrative. Replace them with brand charts and carrier data. Cart, wishlist and histories are device-local. Direct review stops before address entry and Stripe checkout. Catalog filtering in server memory suits the demo. Move facets and pagination into SQL for large inventories, including searches beyond 1,000 matches.

## Notes for the next agent

Invalidate the catalog and home tags after merchandising or moderation changes. Keep customer-specific queries outside cached functions. Refresh totals again when creating checkout sessions and keep payment and stock mutations in the verified webhook flow.
