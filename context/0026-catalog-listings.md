# 0026 — Shared storefront listings and filters

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Catalog images](0025-catalog-images.md), [Workflow](0021-change-based-checks.md), [Header](0018-editorial-header.md)

## What changed (summary)

Shop, category, collection, search, new arrivals, bestsellers and sale share one listing layout. It includes a breadcrumb, serif heading and count, scrollable product type photographs, a sticky toolbar, removable choices, product cards and numbered pages with progress.

## Why

The former department links offered a shopper in Men other departments instead of shirts or trousers. The permanent sidebar also left little space for the price fields. Product types now come from the current selection of merchandise. A drawer gives both price inputs and both slider handles room at every width.

## Details

- `Listing.tsx` renders the routes under `src/app/(store)` with a Suspense grid, existing store error boundary, recovery links and page-aware ItemList positions. The image rail uses ProductPhoto with the shared loading and unavailable tile.
- `ListingControls.tsx`, `FilterDrawer.tsx`, `PriceRange.tsx` and `Listing.module.css` implement the two rails, responsive sticky controls, count badge, Radix dialog, keyboard-accessible accordions, price controls and product grid. The desktop drawer is 28rem wide. The phone sheet uses the whole screen. The view preference is stored locally under `fabrique-view`, separately for small and large screens.
- `src/server/queries/departments.ts` reads the existing public category ID, parent ID, name and slug fields. It follows parent links with a cycle guard. `listingMetadata.ts` resolves the same categories. The flat seed has four departments. An actual child category takes priority over product-name classification. The flat Men, Women and Kids listings use Clothing as a display label.
- `src/schemas/catalog.ts` validates repeated type selections and discount thresholds. `src/lib/listing.ts` shares variant matching between the live count and server results. The drawer receives facet values and availability flags. Checkout prices, discounts and stock are unaffected.
- Header and footer links lead to dedicated listings. Sale is in the Shop menu. `src/app/sitemap.ts` includes the new paths. Existing home anchors remain available.
- `next.config.ts` restores the Next.js default HTML-limited bot list. Blocking metadata for every user agent produced a static shell invariant in development on dynamic listing routes. Dynamic routes enumerate catalog slugs and resolve request parameters under Suspense. The issue was checked in the browser and the overlay was not suppressed.
- The signed-in production flow exposed a Next.js prerender warning from the Supabase session clock. `src/lib/supabase/server.ts` now awaits Next.js `io()` before creating the cookie-backed client so session time is read at request time. Role checks and session validation stay in place.
- No migrations, RLS changes, new environment variables, API routes, Server Actions or webhooks.

## How it works (flow)

1. The server selects products for the route, preserving search matching and rate limits. New arrivals takes the first 24 products in descending creation order. Bestsellers uses the existing sales ranking and falls back to reviewed products when there are no sales. Sale only includes variants whose comparison price exceeds the current price.
2. The selected department includes its descendants. Without child categories, title rules group clothing and accessories into types. Unknown styles appear under Other. Each tile uses a real product from its group. Tab counts respect all filters except the type itself.
3. Edits stay in the drawer until Show results. Closing discards edits. Size, colour, availability, price and markdown must match one variant. Price inputs use rupees and comparisons use integer paise. A reversed range blocks submission. The count and main results use the same predicate.
4. Applying filters, changing sort or switching type resets page to one. URLs retain repeated choices and the search query. For example, `/category/men?type=Shirts&min=2600&max=3100` returns one shirt in the seed. Pages contain up to 12 products. Both the current range and progress are shown.

## How to test / verify

Check all seven routes with the browser console open. Chromium showed no overlay, console errors or warnings and no document overflow at 1440, 1024, 390 and 320 pixels. In the Men drawer, ₹1,500 through ₹3,000 yielded four products on the three requested widths. Both slider thumbs moved independently under pointer input. Shift+Tab stayed inside the panel and Escape returned focus to Filters. The three-column choice survived reload, mobile one-column mode filled the available width and the toolbar remained sticky. Axe found no WCAG A/AA violations in the sampled shop and expanded drawer.

The listing tests cover same-variant discount thresholds and garment types. Playwright catalog and navigation cases reflect the new drawer and dedicated arrivals page. Run lint, typecheck, unit tests and `pnpm demo:test` with local Supabase for the production build and browser suite.

## Known limitations / TODO

The seed has no explicit product-type field. Extend the classification rules for new merchandise or assign child categories. Unrecognized custom colour names retain a text label. A blocked local storage write falls back to the current mounted view.

## Notes for the next agent

Keep the server result and live preview on the same predicate. Avoid counting matching sizes as separate products. Keep the rate-limited search on the server and the draft count local so moving the slider never sends repeated search requests.
