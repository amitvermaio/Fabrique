# 0027 — Phone controls on the development network URL

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Store navigation](0018-editorial-header.md), [Listing navigation](0026-catalog-listings.md)

## What changed (summary)

The development server accepts requests for its own private IPv4 addresses. Guest cart and wishlist actions can generate tokens when a browser on HTTP lacks the native UUID method.

## Why

At the Network URL printed by pnpm dev, Next.js rejected the development WebSocket. Menu, Search, Wishlist and Cart all failed to open. Account was a normal link and still worked. HTTP on the network also lacked crypto.randomUUID, so shopping actions needed a compatible token source.

## Details

- `next.config.ts` reads local interfaces at startup in development. It includes only exact non-internal private IPv4 addresses in allowedDevOrigins. There are no wildcard hosts or hardcoded machine addresses.
- `src/store/shopping.ts` uses the native UUID method when available. Otherwise the two guest token creation sites use crypto.getRandomValues and set the UUID version and variant bits.
- No changes to header components, styling, navigation, page content, auth, database, APIs, Server Actions, webhooks or environment settings.

## How it works (flow)

The browser connects to the same development host it opened. Client interactions start normally. A guest action creates a token for the request or the saved bag using the available browser API. The existing UUID validation and merge flow stay in place.

## How to test / verify

Start pnpm dev on the computer and open the printed Network URL on the same Wi-Fi. Reload the tab after restarting the server. Tap Menu, Search, Wishlist and Cart. Save a product, move it from Wishlist to Cart and reload the home page. Check that the cart still includes the item.

Chromium with touch emulation at 390px reproduced the failures using the actual LAN address before the fix. Afterward all four panels opened without browser errors, and a guest Oxford Cotton Shirt in M persisted through navigation. The HTTP session had no native randomUUID method.

Lint, typecheck, all 110 unit tests and the production build passed. Playwright passed 58 cases with four device-specific skips.

## Known limitations / TODO

Verification used a mobile browser profile on the development machine. Physical phone connectivity depends on network isolation and firewall rules. Restart pnpm dev if the computer changes network addresses.

## Notes for the next agent

Keep the development origin list restricted to this machine. Avoid broad cross-origin exceptions or changes to production headers.
