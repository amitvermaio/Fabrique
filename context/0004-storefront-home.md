Superseded by: [0005-catalog-images-performance.md](0005-catalog-images-performance.md) for demo photography and initial rendering

# 0004 — Storefront homepage

- Date: 2026-12-19
- Author: Codex
- Commit: see git log for message
- Related: [Storefront scaffold](0002-storefront-scaffold.md), [Supabase commerce and auth](0003-supabase-commerce.md)

## What changed (summary)

The home route renders a shoppable Coastal Edit campaign, three featured collections, new arrivals, a welcome offer, bestsellers, the brand story, testimonials, a photo gallery and a newsletter form. Header controls open search, saved products and a cart drawer.

## Why

The storefront now uses the same published catalog and approved reviews available through the Supabase API. The initial photograph and navigation remain usable while the optional 3D effect loads.

## Details

- The server page in `src/app/(store)/page.tsx` composes the campaign and streams catalog content behind Suspense. `src/server/queries/home.ts` reads public products, variants, images, collection membership and reviews under anonymous RLS. It uses Next.js cache tags `home` and `catalog` with the minutes profile. The production build revalidates after one minute.
- Only the server service client reads the active WELCOME10 campaign and the most recent 1,000 eligible order lines. No order records go to the browser. `src/lib/catalog.ts` combines units across variants for paid, processing, shipped and delivered orders. Without sales it uses approved review scores and count, labeled on the shelf. Product ordering uses newest creation time with slug as a stable tie breaker.
- `src/components/store/` contains the hero, collections, product shelves, quick view, header, shopping drawer, editorial sections and newsletter. Radix dialogs provide keyboard navigation and focus management. `src/store/shopping.ts` stores product IDs and variant quantities on the device using Zustand. The client displays prices and limits quantities to available stock. It has no authority over checkout totals or inventory.
- `public/collections.png` and `public/journal.png` are original generated campaign sheets displayed with CSS crops and next/image. The gallery is editorial and does not call Instagram. Product photography uses the seeded Unsplash URLs allowed in `next.config.ts`. `src/app/globals.css` defines editorial typography and smooth scrolling. `src/components/shared/Reveal.tsx` and `src/app/template.tsx` use Framer Motion.
- Product photos retry once using a 480-pixel source at lower quality if the original request fails. The unavailable state preserves the card geometry and shopping controls if the retry also fails.
- The public `subscribe` Server Action in `src/server/actions/newsletter.ts` validates an email with the shared Zod schema, normalizes it and inserts it into newsletter_subscribers. Duplicate inserts return the same success response without exposing membership. Other failures return retry feedback. The service key stays server-only. No new tables, migrations, policies, RPCs, webhooks or environment variables were added.

## How it works (flow)

1. Next Image preloads the coastal photograph. Hero copy and the collection button render without WebGL.
2. After hydration and a short delay, the hero checks the viewport, pointer, reduced motion, data saver, reported device memory and hardware concurrency. It requires at least 1024 CSS pixels, a fine pointer, WebGL 2 without a major performance caveat, and at least four cores and 4 GB where reported. Unsupported devices retain the photo.
3. When visible and eligible, `next/dynamic` imports `src/components/3d/Cloth.tsx` with server rendering disabled. A Suspense skeleton covers loading and an error boundary protects the static image. A 160 by 32 segment plane uses GPU displacement and interpolated normals. No model download, physics engine or postprocessing is needed. The canvas covers only the lower left portion of the campaign. Pixel ratio is capped at 1.25. Pointer input updates shader uniforms and image parallax without per-frame React renders.
4. Pausing, leaving the viewport or opting into reduced motion unmounts the canvas and resets parallax. Reduced motion also suppresses card tilt, reveals and smooth scrolling.
5. Collection and search panels filter loaded products. Quick view lets visitors select an available size and colour and add the corresponding variant. The header exposes the device-local cart and wishlist after hydration.

## How to test / verify

Run `pnpm install --frozen-lockfile` and provide the existing Supabase URL, anonymous key and service role key in local environment settings. Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`. For Playwright against the production build, set `E2E_PRODUCTION=1` and run `pnpm e2e --workers=2`.

Check the campaign at desktop and phone widths, pointer movement, pause, keyboard focus return, reduced motion, product search, variant choice and saved items after reload. Check validation using an invalid email. Use an authorized test inbox for a real newsletter signup. Tests in `tests/catalog.test.ts` cover ranking and formatting. `e2e/store.spec.ts` exercises the storefront and includes an axe scan.

## Known limitations / TODO

The homepage loads at most 100 published products and shows up to 12 on each shelf. Search filters this selection locally. The initial catalog has no qualifying sales and the reviews are seeded examples. The collection images correspond to the coastal, everyday and weekend slugs. Replace the seeded product photographs with exact SKU photography before launch. Device-local lists do not sync to accounts. Newsletter signup records consent in the database but does not send email. Checkout and email campaigns are separate work.

## Notes for the next agent

Preserve anonymous RLS on public catalog reads. Keep privileged merchandising queries on the server. Invalidate the catalog and home tags when admin publishing is implemented. Revalidate stock and pricing in trusted checkout code. Check the WebGL and static paths independently after motion changes.
