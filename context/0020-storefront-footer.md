# 0020 — Storefront footer

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Header](0018-editorial-header.md), [Light-only storefront](0019-light-only.md)

## What changed (summary)

Every route in the storefront layout now ends with the same charcoal footer. It contains the newsletter form, sharing links, four navigation columns, card badges, copyright, a back-to-top link and a cropped Fabrique signature.

## Why

Customers can subscribe or find support from any storefront page. A left-aligned form keeps the main links beside it at tablet and desktop widths. The largest type belongs to the signature at the foot of the page.

## Details

- `src/components/store/Footer.tsx` renders Shop, Customer care, Company and Legal. It retains public store contact details, privacy, terms, shipping, returns and cookie preferences. Visa, Mastercard and American Express are drawn in one inline SVG.
- `Newsletter.tsx` uses the existing email schema, pending and feedback states and subscribe action. `src/app/(store)/page.tsx` drops the duplicate form. The home promotion still shows the active coupon and terms. The shared form makes no coupon promise.
- `Story.tsx` gives the gallery a destination for the Company link.
- `FooterWordmark.tsx` and `Footer.module.css` isolate the signature, animation, charcoal palette and focus styling. The rest of the site stays light-only.
- `e2e/store.spec.ts` checks the signature width, one-time playback and reduced motion on the shop page.
- No database, API, Server Action, webhook, authentication or environment changes.

## How it works (flow)

The store layout renders the footer on the server. The form validates the address and submits to the existing rate-limited newsletter action. It displays the result inline and clears the field on success.

The decorative SVG reserves its aspect ratio before the font loads. Libre Caslon Display clips a satin gradient to one line of text. The baseline falls just below the viewBox. When the mark first intersects the viewport, an observer starts a 4.8-second diagonal highlight and disconnects. Without motion permission or observer support, only the static signature appears. The entire signature is hidden from assistive technology.

## How to test / verify

For this UI-only change, the final checks are `pnpm lint`, `pnpm typecheck` and `pnpm build`. Unit and end-to-end tests were skipped on the final pass because the change was UI-only. Check the signup error with an invalid email, tab through links, open cookie preferences and use Back to top. Scroll down twice to check that the light only passes once.

Before the workflow changed, 106 unit tests passed. The initial production Playwright run had 55 passes, four device-specific skips and one ambiguous desktop selector. Both signature checks passed. The header test now targets the Main navigation because New arrivals also appears in the footer. The rerun was stopped when the owner changed the workflow, so the revised selector was not retested.

Reviewed Chromium screenshots at 1440, 1024 and 390 pixels. The form sits beside the columns at both larger widths. Mobile uses two columns below the form. The right edge of the final letter stays visible and the document width matches the viewport.

## Known limitations / TODO

No official social profiles are configured. Share Fabrique opens WhatsApp, Facebook or LinkedIn with the public home URL from `NEXT_PUBLIC_SITE_URL`. Card availability depends on the Stripe account and issuer.

## Notes for the next agent

Keep the signature outside the padded content. If the logo font changes, check the SVG text metrics, the top of the b and the right edge of the e at all three widths. Keep one newsletter form per page.
