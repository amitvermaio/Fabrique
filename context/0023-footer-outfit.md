# 0023 — Outfit for the footer wordmark

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Wordmark fit](0022-footer-wordmark-fit.md), [Checks](0021-change-based-checks.md)

## What changed (summary)

Only the large Fabrique signature at the bottom of the storefront uses Outfit. Its bottom padding is 25% smaller.

## Why

The owner requested a geometric sans serif based on a type reference and less space below the signature.

## Details

- `src/components/store/FooterWordmark.tsx` loads Outfit 400 and 500 through next/font/google with preloading disabled. Only the signature wrapper receives the generated class. It retains its normal weight.
- `src/components/store/Footer.module.css` removes the serif override from `.mark`. The bottom value of padding-block changes from `clamp(1rem, 3vw, 4rem)` to `clamp(0.75rem, 2.25vw, 3rem)`. The top value stays the same.
- No changes to other UI, routes, database, API, actions, webhooks or environment variables.

## How it works (flow)

The SVG text inherits Outfit from its own wrapper. Its dimensions, gradient and sweep stay fixed. Scaling each term of the bottom clamp by 0.75 preserves the original responsive breakpoints.

## How to test / verify

Inspect the bottom signature on /shop. Chromium reported Outfit on the SVG text and DM Sans on the surrounding footer. Bottom padding measured 32.4, 23.04, 17.28 and 12 pixels at viewport widths of 1440, 1024, 768 and 390 pixels respectively. No horizontal overflow appeared.

Checks run were `pnpm lint`, `pnpm typecheck` and `pnpm build`. Unit and end-to-end tests were skipped because the change was UI-only.

## Known limitations / TODO

Outfit is a visual match chosen by the owner. The exact reference typeface is unconfirmed.

## Notes for the next agent

Keep the font class on the signature wrapper only. The header logo retains its original serif.
