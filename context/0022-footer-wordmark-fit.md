# 0022 — Full footer wordmark and Stripe payment line

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Storefront footer](0020-storefront-footer.md), [Checks by change type](0021-change-based-checks.md)

## What changed (summary)

The complete Fabrique signature now sits inside the same horizontal gutters as the footer columns. A small lock and the words “Secure payments powered by Stripe” replace the payment badges.

## Why

The owner wants the whole word visible on every screen, including the final e and the tail of the q. This supersedes the intentional crop described in 0020.

## Details

- `src/components/store/Footer.tsx` removes the inline CardMarks SVG. A repository check found no other card badges or separate badge assets. The copyright and Back to top link share a row. The payment line sits between them on wider screens and above them on phones.
- `src/components/store/FooterWordmark.tsx` uses the shared px-gutter utility. Its responsive SVG has a 1000 × 340 viewBox with the baseline at 235. Both gradient layers cover the full height of the letters.
- `src/components/store/Footer.module.css` removes overflow cropping, adds fluid vertical padding and extends the sweep so it fully clears the taller lettering.
- No database, API, Server Action, webhook, payment processing, route or environment changes.

## How it works (flow)

The shared gutter uses clamp with 5vw. The SVG fills that remaining width, scaling its single line and reserved space together. The text shape confines the gradient and moving highlight. The existing observer disconnects after the first reveal. Reduced motion keeps the static gradient.

## How to test / verify

Reviewed Chromium screenshots on /shop at 1440, 1024, 768 and 390 pixels. The document width matched each viewport. The signature measured about 1296, 922, 691 and 351 pixels wide respectively. Checked the mobile sweep with motion enabled and the static lettering with reduced motion.

The following UI-only checks passed — `pnpm lint`, `pnpm typecheck` and `pnpm build`. Unit and end-to-end tests were skipped because the change was UI-only.

## Known limitations / TODO

The visual review used Chromium. If the display font changes, check the glyph bounds again.

## Notes for the next agent

Keep the wordmark aligned with the columns. The SVG text clip confines the two fills to the glyphs. Leave space below the baseline for the descender.
