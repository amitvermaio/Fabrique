# 0019 — Light-only storefront and owner studio

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Scaffold](0002-storefront-scaffold.md), [Owner panel](0010-owner-panel.md), [UI review](0016-ui-review.md), [Header](0018-editorial-header.md)

## What changed (summary)

The owner chose one light-only interface across shopping, checkout, account and administration. Fabrique uses warm off-white surfaces, ink text and the existing sea blue accent. There is no appearance selector or saved appearance preference.

## Why

The first frame, hydrated page and native controls should all agree, regardless of the device preference or a previous visit. The server and CSS can supply that appearance without a client-side switch.

## Details

- Removed the appearance provider, its dependency and lockfile entries, alternate CSS palette, conditional utility variants, header and owner controls, preference copy and persistence assertions. Playwright no longer forces a particular browser appearance.
- The root layout supplies light viewport metadata, mounts Sonner and retains shopping synchronization. The standalone failure document declares the same scheme independently. Global CSS sets the browser color scheme to light.
- The campaign data uses sunlit and shadow to describe photographs. The header and hero styles still choose legible ink or white lettering over the image. The solid header always uses the same warm paper surface.
- The owner authorized a one-time correction to AGENTS.md and existing handoffs. Entries 0002, 0010, 0016 and 0018 now describe the current interface. The usual history rule still applies to future changes.
- No database, authentication, environment, route, pricing or webhook changes.

## How it works (flow)

The browser receives the light scheme before hydration. Shared CSS supplies one palette throughout. Hydration starts shopping and notification services without reading or writing a color preference. The existing consent script still restores the browsing-history choice.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. With local Supabase available, pnpm demo:test builds and exercises the production app. Check home, shop, product, cart, checkout, account and admin on desktop and mobile. Reload with a contrasting device preference. Check the initial background, native fields, menu, slide lettering and keyboard focus.

Lint, typecheck, all 106 unit tests and the production build passed. Playwright passed 54 cases with four device-specific skips. Chromium checks at 1440px and 390px covered all seven page types, including populated and empty cart and checkout states. The browser reported light on every sampled frame with a conflicting device preference and saved value. The automated contrast scan reported no violations on the sampled desktop screens.

## Known limitations / TODO

Browser accessibility overrides remain under the visitor’s control. An obsolete value may remain in browser storage on a returning device. Fabrique ignores it.

## Notes for the next agent

Keep the CSS color tokens for Tailwind utilities. Campaign lettering is about photograph contrast only. Keep the consent script, shopping sync and toast host independent of the palette.
