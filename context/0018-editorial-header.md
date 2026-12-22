# 0018 — Home navigation and campaign art direction

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Original carousel](0017-hero-carousel.md), [UI review](0016-ui-review.md)

## What changed (summary)

The home header overlays four new campaign photographs. The center wordmark stays on the viewport axis while shopping links occupy the left and search, wishlist, account and bag controls occupy the right. Other storefront pages keep a solid header in the document flow.

## Why

The old header separated the navigation from the campaign, and all four photographs placed a single portrait on the same side. The new sequence alternates a coastal walk, a tabletop study, a moving street portrait and a pair of dancers. Each composition has its own space for the headline.

## Details

- Header.tsx and Header.module.css under src/components/store handle the announcement, direction-aware scrolling, 250ms scrim and solid transitions, animated count, centered logo, category menu and full-screen mobile dialog. The wordmark uses Libre Caslon Display. DM Sans carries navigation and controls.
- Suggestions.tsx shares the existing autocomplete, keyboard selection, consent-aware history and search submission between the desktop inline field and the mobile shopping panel.
- The store layout wraps the route-aware header in Suspense for dynamic route prerendering. The home page places the consent prompt immediately after the hero. Other routes keep it below navigation.
- src/lib/campaigns.ts now defines layout, alignment, background tone, CTA treatment, focal point and image for each story. Hero.tsx and Hero.module.css keep the progress clock, replace arrows with a counter and support horizontal mouse drags with public/drag.svg. Keyboard arrows and swipes remain available.
- No changes to database records, migrations, roles, APIs, checkout, dependencies or environment variables.

### Original photography

The built-in imagegen tool produced all four images. Sharp encoded 1920 × 1080 WebPs under public/hero. Distinct filenames prevent old optimizer cache entries from serving earlier portraits. The menu also uses individual crops from the existing Kids and Accessories catalog sheets.

| Asset | Bytes | Direction and layout |
| --- | ---: | --- |
| dusk.webp | 158354 | Left headline over the sea, ivory CTA |
| still-life.webp | 259218 | Left image and separate butter panel with ink CTA, stacked on phones |
| blue-hour.webp | 95202 | Right-aligned tailoring story and outlined CTA |
| courtyard.webp | 205454 | Lower centered festive story and underlined CTA |

The prompt set called for one original horizontal, full-bleed 16:9 editorial photograph per subject, natural cinematic light, warm highlights, cool shadows, subtle film grain and no text, logos or brand names.

1. Coastal Edit. Sweeping long shot on rocky beach at dusk, solo adult South Asian woman barefoot walking right with a dramatic wind-blown flowing ivory dress trailing in motion, head x72% y29%, full body to y90%. Dark teal ocean and distant shadowed mountains empty on left half for white type. Copper horizon and deep muted dusk sky. Golden rim light.
2. Summer Linen. High angle sunlit flat lay, close detail of folded sage linen camp collar shirt with mother of pearl buttons, amber sunglasses and lemon, tactile fabric on a pale butter yellow studio table, diagonal sunlight shadows. Objects grouped at x32% y52% entirely on left 55%, right clear yellow. No people.
3. Urban Tailoring. One young adult South Asian man in a beautifully cut dark navy double-breasted wool suit, over his shoulder turning towards lens while striding across a city street in blue hour, silver cuff and white shirt. Dynamic candid close waist-up crop. Wet pavement streaks, blurry moving taxis and tungsten city lights, architectural glass in slate blue. Anchor him in the left third with a softly blurred navy background on the right.
4. Festive Ethnic Edit. Intimate candid pair of adult Indian women laughing dancing together in sweeping gold and crimson silk saris, in a Mughal sandstone arcade, gold morning light, faces together in center x43% and 57%, y34%. Dark arch above, blurred wine silk folds lower third clear for white type.

## How it works (flow)

The selected route segment determines whether the header overlays the campaign. CSS reads the active slide tone from the hero. The linen still life uses ink lettering. The remaining photographs use white lettering. Focus, hover or a panel overrides that choice with warm off-white. Past the header, downward scrolling hides it and upward movement restores it. The announcement dismisses for the mounted header. Radix traps menu focus and restores the trigger on Escape.

The active progress bar completes in six seconds. Hover, keyboard focus, manual pause, offscreen state and hidden tabs suspend rotation. Reduced motion leaves manual controls available. Only the opening image receives high priority.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. With Docker and local Supabase running, pnpm demo:test builds and exercises the production app. See e2e/hero.spec.ts for drag, swipe, layout stability, reduced motion, playback, announcement dismissal, scroll direction and menu focus. The storefront test scrolls up after anchor navigation and checks the whole header is visible before exercising search. Hiding starts after interaction so a restored scroll position on reload keeps the cart accessible.

Chromium previews covered 1440 × 900, 1024 × 900 and 390 × 844. Each slide started at y=0 with no horizontal overflow. The hero measured 783px tall on the two larger screens and 760px on the phone throughout the rotation. Check both menu layouts, switch to Linen to inspect ink lettering, then hover the navigation and verify the warm off-white background.

The final run passed lint, typecheck, 106 unit tests and the production build. Playwright passed 54 cases with four intentional device-specific skips.

## Known limitations / TODO

The phone checks use browser emulation. The campaigns retain their existing category, search and drawer destinations. The photographs are editorial illustrations of the collections.

## Notes for the next agent

Keep the two-tone scrim and the current slide in sync. Check the header against faces at the smallest width and use fresh filenames when replacing public campaign assets.
