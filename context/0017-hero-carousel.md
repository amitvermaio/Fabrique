# 0017 — Seasonal campaign carousel

- Date: 2026-12-21
- Author: Codex
- Commit: see git log for message
- Related: [UI review](0016-ui-review.md), [Quality checks](0014-quality.md)

## What changed (summary)

The home hero now rotates through four original fashion photographs. The coastal campaign retains its shopping drawer and the optional desktop cloth effect. The navigation and catalog stay unchanged.

## Why

One editorial spread can now introduce four seasonal edits without pushing the catalog down the page. Desktop copy sits over open sky or stone. A bottom gradient keeps the mobile copy below the portrait. Two lines of reserved headline and description space keep the shopping button in the same place.

## Details

- src/lib/campaigns.ts holds the typed sequence, image paths, alt text, crop positions, labels, titles, descriptions and shopping actions. Each entry opens a collection drawer or navigates to an existing route.
- src/components/store/Hero.tsx handles navigation, selective image loading, Framer Motion copy entrances and the existing device-gated React Three Fiber effect. Hero.module.css controls the gradient, zoom, responsive height and progress timeline.
- e2e/hero.spec.ts covers timing, focus, pointer pauses, manual playback, wraparound, touch, reduced motion, image priority and geometry on both Playwright device profiles.
- No new routes, dependencies, database objects, API calls for campaign data, authentication rules, webhooks or environment variables.

### Photography

All four images were generated with the built-in imagegen tool. No external stock images or hotlinks were used. Sharp encoded 1920 × 1080 WebPs at quality 86.

| File in public/hero | Bytes | Shopping action |
| --- | ---: | --- |
| coastal.webp | 125234 | Open the existing coastal collection |
| linen.webp | 128426 | /search?q=linen |
| tailoring.webp | 99648 | /search?q=blazer |
| festive.webp | 122492 | /category/accessories |

The prompt set used this shared direction with one subject per image.

> Generate one premium photoreal fashion campaign photograph, wide horizontal 16:9 full bleed, 1920x1080 or higher. [Subject] Composition strict: one subject from mid-thigh up on RIGHT third, face center x=73% y=28% of frame, head completely inside frame with headroom. Left 55% entirely empty light negative space, a natural continuation of the location. Candid confident poise. Natural skin texture and sharply detailed textiles. Soft late afternoon daylight, muted silver highlights, gently warm skin tones, subtle analog medium-format film grain and low saturation. No lettering, no logos, no text, no brands, no graphic elements, no collage, no watermarks.

1. The Coastal Edit. A striking adult South Asian woman in an oversized honey camel gabardine trench over an ivory rib knit, windswept long dark hair blowing right, calmly looking at the camera, sea cliffs at right. Muted pale blue sky and hazy blue ocean horizon recede on left.
2. Summer Linen. A handsome adult Indian man with tousled black curls wearing an unbuttoned oatmeal linen overshirt over a white vest and light stone pleated trousers, at a sunlit seaside villa, looking left. Sunlit ivory limewash wall with faint palm shadow on the left.
3. Urban Tailoring. A stylish adult South Asian woman with slicked back dark hair wearing sculptural charcoal oversized single breasted wool suit over white shirt, walking past pale grey contemporary stone architecture, looking toward camera. Quiet pale grey stone background on left.
4. Festive Ethnic Edit. Elegant adult Indian woman in sumptuous deep wine silk sari with a delicate antique gold woven border on her shoulder, long dark hair in a loose bun and artisan gold earrings, looking back over her shoulder. Indian sandstone arches in soft focus at far right, softly lit pale warm plaster on left.

## How it works (flow)

1. Next Image renders only Coastal initially, using preload and high fetch priority. Full-width sizes let the optimizer serve smaller candidates. After the active image loads and playback runs for 1.8 seconds, mount the next lazy image. A manual jump requests its destination immediately. Keep the previous picture behind the incoming 800ms fade.
2. The active bar's six-second CSS animation advances the campaign on completion. The 4.5% zoom shares its duration and play state. Mouse hover, keyboard focus, an open shopping panel, a hidden tab and an offscreen hero suspend progress. The pause button stays paused across navigation until explicitly resumed.
3. Arrow keys work inside the carousel. Horizontal swipes leave vertical scrolling available. The current indicator and slide position are exposed to assistive technology. A polite live region announces manual choices without reading every automatic advance.
4. Reduced motion removes the playback control and stops automatic advances, zoom, transitions, copy animation and WebGL. All four selectors still work.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. With local Supabase running, pnpm demo:test builds and runs the complete suite. On /, move the pointer outside the hero and watch the bars. Pause halfway, use Tab and arrow keys, swipe on a phone, then test each shopping action. Toggle reduced motion while the progress bar runs.

Chromium measurements at 320, 390, 640, 768, 1024, 1366, 1440 and 1920px showed identical hero heights and CTA offsets across all four slides at each width. A 1280px preview recorded no layout-shift entries during automatic slide changes after initial font and image load. The three additional shopping destinations returned product cards.

Lint, typecheck, all 106 unit tests and the production build passed. Playwright passed 52 cases with four intentional device-specific skips, including successful manual and automated carousel checks on both profiles.

## Known limitations / TODO

The catalog has no dedicated linen, tailoring or festive collections. The last three buttons explicitly describe the available searches or accessories category. The photographed sari is editorial styling and has no matching product listing. Browser checks use Chromium emulation.

## Notes for the next agent

Keep each image path unique. Check faces at 320px and maintain the two-line copy budget when replacing a campaign. Next.js 16 deprecates the priority prop in favor of preload. Keep preload on the first image only.
