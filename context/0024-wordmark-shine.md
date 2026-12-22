# 0024 — Repeating footer wordmark shine

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Wordmark fit](0022-footer-wordmark-fit.md), [Outfit](0023-footer-outfit.md)

## What changed (summary)

The giant Fabrique signature now catches a warm diagonal highlight every five seconds while visible. This replaces the single pass described in 0020.

## Why

The owner requested a short recurring glint with a quiet interval, without changing the satin lettering or its spacing.

## Details

- `src/components/store/FooterWordmark.tsx` keeps the existing SVG text clip, base fill, Outfit metrics, padding and decorative semantics. The new gradient has soft transparent edges and peaks at 42% opacity.
- `src/components/store/Footer.module.css` animates only the highlight transform. The motion preference controls whether the strip exists visually.
- The wordmark assertion in `e2e/store.spec.ts` checks repetition, pause and resume. The previous assertion called finish on a finite animation, which would throw on an infinite one.
- No other UI, route, database, API, action, webhook or environment changes.

## How it works (flow)

IntersectionObserver toggles the visible class on the signature. The CSS animation starts paused. While visible, the 45-degree band travels down and right over the first 32% of a five-second cycle, then rests beyond the text for 3.4 seconds. Leaving the viewport pauses playback. Reduced motion leaves just the static satin fill.

## How to test / verify

Reviewed Chromium frames at 1440, 1024 and 390 pixels, including the glint at 0.8 and 5.8 seconds and the resting state at 3 seconds. Document width matched each viewport. The animation clock stopped off-screen and resumed on return. Reduced motion removed the animation.

Ran `pnpm lint` and `pnpm build` only as requested. Unit and end-to-end tests were skipped because this change was UI-only.

## Known limitations / TODO

Browsers without IntersectionObserver display the static signature.

## Notes for the next agent

The strip extends beyond the SVG so it covers the entire diagonal. Keep it inside the text clip and preserve the off-screen positions at both ends of the cycle.
