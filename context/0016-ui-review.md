# 0016 — Storefront and studio UI review

- Date: 2026-12-21
- Author: Codex
- Commit: see git log for message
- Related: [Quality checks](0014-quality.md), [Local demo and CI](0015-demo-ci.md)

## What changed (summary)

Section 6 of AGENTS.md now requires reading the repository's frontend-design skill first for UI work. The supplied skill, license and lockfile travel with the repository. This pass covers the storefront, authentication, account and owner studio. The hero and storefront navigation retain their existing design.

## Why

At 320px, cards with a two-line name or rating put the price and Compare action at different heights. Order date fields clipped their year. Empty returns suggested clearing filters even on a fresh inbox. A solid loading rectangle gave shoppers no indication of what would appear.

## Details

- In src/app/globals.css, keep the existing paper #fcfbf8, ink #191e22, slate #535a5f, sea blue #305773 and night #14191d. Give interactive borders their own contrast token while keeping subtle separators. Match native form controls to the theme. Use a single two-tone keyboard focus treatment.
- Keep Libre Caslon Display for titles and DM Sans for labels, prices and actions. Scale page headings from 36 to 48 CSS pixels at the default root size. Keep account subheadings smaller on phones. Remove redundant labels in Story and Help, use sentence case in the footer and product details, and give disclosures and links clearer interaction feedback.
- In src/components/store, align the photo, name, rating, colour, price and comparison controls in product rows. Strengthen hover and selection feedback for quick view, wishlist, variants, filters and pagination. Keep the product and review information left aligned. Make the saved-item and cart states explain the next step and give empty shelves a path to the shop.
- Replace solid loading blocks with content-shaped placeholders or a readable loading status in the account, cart, studio and product feedback section. Preserve reduced motion and status announcements. Give the missing-product page mobile gutters.
- In src/app/admin and src/components/admin, add a keyboard skip link, increase the close target, align report controls, compact phone metrics, stack narrow date filters and constrain CSV upload. Distinguish filtered results from genuinely empty lists. Hide pagination when a single page needs no navigation.
- No changes to routes, database, migrations, permissions, server actions, webhooks or environment variables. No new application dependencies.

## How it works (flow)

The existing theme class selects control colors. A shopper tabs from the photo to Quick view, opens it with Enter and returns to the trigger with Escape. The product grid lets the name and rating area absorb extra row height so prices line up. In the studio the existing query determines whether to offer Clear filters or explain when records appear.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. With local Supabase running, pnpm demo:test also builds and runs the production Playwright suite with signed payment fixtures. The demo creates local test orders as documented in 0015.

- e2e/quality.spec.ts checks keyboard focus and reflow across 320, 360, 375, 390, 412, 768 and 1024px. Compare the first two shop cards, empty cart and wishlist, and the Oxford Cotton Shirt details in both themes.
- e2e/purchase.spec.ts checks the local owner at 320px, including date input width, expanded CSV import, filtered returns and recovery. Also check the dashboard, inventory, payments, coupons, shipping, customers, moderation and settings.
- The initial Chromium review used screenshots and axe on 20 narrow pages, including login, contact, profile, addresses and orders. The dark follow-up covered 14 pages including home, checkout and the studio. The selected automated WCAG rules reported no violations on those samples. Manual inspection identified the spacing and clipping issues above.

## Known limitations / TODO

Local verification passed lint, typecheck, all 106 unit tests and the production build. Playwright passed 48 cases with four intentional device-specific skips. The mobile reflow and owner checks ran on mobile, while the signed purchase and signed-in wishlist journeys ran on desktop.

Chromium emulation and automated scans cover selected states. They do not establish full WCAG compliance or physical device and screen reader coverage. Hosted Stripe and external email are outside this visual pass.

## Notes for the next agent

Read .agents/skills/frontend-design/SKILL.md before UI work. Keep the existing hero and navigation until their separate design briefs. Keep interactive borders distinct from decorative separators and check both themes when changing either.
