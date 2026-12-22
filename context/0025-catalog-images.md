# 0025 — Shared storefront catalog images

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Checks](0021-change-based-checks.md), [Campaign navigation](0018-editorial-header.md), [UI review](0016-ui-review.md)

## What changed (summary)

Storefront photography uses one loading and unavailable state. A centered serif F sits on a light grey tile. A soft highlight moves down the tile while the request is pending. A successful photo fades in over the tile. A missing or failed photo leaves a quiet, static F.

## Why

Products should hold their space even on slow connections and when a catalog photo is unavailable. Cropped demo sheets need a placeholder centered in the individual tile rather than across the entire sheet.

## Details

- `src/components/store/CatalogImage.tsx` owns Next Image, source changes, optional retry and sheet crops. `ProductPhoto` accepts a product name, image and optional demo photo. Pass `lead` only for a priority image.
- `ImageFrame.tsx` and `CatalogImage.module.css` provide the reserved layers, accessible error label, responsive Libre Caslon Display F and CSS motion. The placeholder is decorative and ignores pointer events. The photo retains the caller’s alt text.
- ProductCard, Gallery, Comparison and Cart use ProductPhoto. This covers listings and search results, quick view, wishlists, related and recent items, zoom, thumbnails, viewer fallback, cart drawer and saved items.
- Collections, Header, Hero, Story and Community use CatalogImage for featured collections, departments, campaigns, editorial tiles and product review photos. Hero tracks settled requests so a failed slide can display its fallback.
- `OrderThumbnail.tsx` maps variant IDs to the cached public catalog once per server render for account order history, detail and OrderDetails confirmation screens. The order list and confirmation selects in `src/server/queries/account.ts` and `orders.ts` now include the existing order item variant ID. Ownership checks, order amounts and customer access are unchanged.
- No migrations, API routes, Server Actions, webhook, environment or dependency changes.

## How it works (flow)

Give the parent a positioning context and reserved dimensions. Use a real description for informative photos or an empty alt when adjacent text already names the same content.

```tsx
import { CatalogImage } from "@/components/store/CatalogImage";

<div className="relative aspect-[4/5]">
  <CatalogImage src={image} alt={name} sizes="(max-width: 768px) 50vw, 25vw" className="object-cover" />
</div>
```

The source and crop identify a request. A changed selection starts fresh. The loading pseudo-element skews by 20 degrees and translates vertically every 1.8 seconds. A successful load stops the shine and reveals the photo over 240ms. With reduced motion the transition is immediate. After an optional distinct retry source fails, the image is removed and a screen-reader-only image label announces availability. Missing URLs go directly to this state. Demo products retain their smaller Unsplash retry.

## How to test / verify

Ran lint, typecheck and production build. Unit and end-to-end execution was skipped under the UI-only rule. `tests/catalogImage.test.tsx` adds rendering cases for loading, loaded, error and missing sources.

For visual checks in Chromium, delay and then block catalog requests on /shop. The measured tile remained 321 × 401 pixels while loading and loaded. Check the static fallback after both sources fail. On home, verify all four department images, the active campaign and three featured collections. At 390px with reduced motion and blocked image requests, the product gallery showed Image unavailable with no animation or page overflow.

## Known limitations / TODO

Order thumbnails use current public photos. Archived or unavailable items retain their historical name and details with the static tile. The authenticated order screens were not visually exercised in this pass.

## Notes for the next agent

Keep the placeholder outside the sheet crop. Supply sizes appropriate to the image resource and retain the fixed aspect ratio on the parent. Keep private return uploads behind the existing authenticated links.
