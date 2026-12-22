# Fabrique project history

Read [AGENTS.md](../AGENTS.md) first, then read the highest-numbered entries below. Add a new, consecutively numbered record and its index row in the same commit as each change. Preserve earlier records and mark superseded entries as described in section 7 of AGENTS.md.

| Number | Title | Date | Summary |
| --- | --- | --- | --- |
| 0001 | [Project overview](0001-project-overview.md) | 2026-12-18 | Records the Next.js starter, planned storefront and admin architecture, and local verification steps. |
| 0002 | [Storefront scaffold and full overview](0002-storefront-scaffold.md) | 2026-12-18 | Documents the pnpm setup, source tree, storefront shell, design tokens, tests and deployment. |
| 0003 | [Supabase commerce and auth](0003-supabase-commerce.md) | 2026-12-18 | Describes the hosted schema, 27 tables, policies, transactional RPCs, seed, generated types and account flows. |
| 0004 | [Storefront homepage](0004-storefront-home.md) | 2026-12-19 | Explains the cloth shader, Supabase merchandising, product interactions, motion fallbacks and newsletter signup. |
| 0005 | [Catalog photography and homepage performance](0005-catalog-images-performance.md) | 2026-12-20 | Replaces demo image requests with local catalog sheets and reduces work before the first scroll. |
| 0006 | [Catalog, search and product details](0006-catalog-and-products.md) | 2026-12-20 | Covers URL filters, search, live variants, direct review, moderated photos, votes and Q&A. |
| 0007 | [Cart, wishlist and server pricing](0007-cart-and-pricing.md) | 2026-12-20 | Documents account sync, guest merging, stock checks, discount and shipping calculations, and admin settings. |
| 0008 | [Stripe checkout and payment fulfillment](0008-stripe-checkout.md) | 2026-12-20 | Maps reservations, Stripe test sessions, signed webhooks, transactional fulfillment, refunds, guest access and Resend delivery. |
| 0009 | [Customer account and after-sales service](0009-customer-account.md) | 2026-12-20 | Covers personal settings, address book, tracking, invoices, reorders, return evidence, reviews, wishlist and notification delivery. |
| 0010 | [Owner dashboard and order fulfillment](0010-owner-panel.md) | 2026-12-20 | Covers role checks, reporting, order operations, stock restoration, shipment emails, documents and audit records. |
| 0011 | [Payments, refunds and Stripe reconciliation](0011-admin-payments.md) | 2026-12-20 | Documents the ledger, staff refund requests, webhook settlement, stock options, payment checks and refund mail. |
| 0012 | [Catalog, inventory and store management](0012-store-management.md) | 2026-12-20 | Covers product media, CSV, inventory, customers, moderation, return refunds, coupons, shipping and included tax. |
| 0013 | [Marketplace discovery and customer care](0013-marketplace.md) | 2026-12-21 | Covers purchase recommendations, comparison, optional history, scheduled email, support and public search metadata. |
| 0014 | [Storefront quality and request safeguards](0014-quality.md) | 2026-12-21 | Compares mobile Lighthouse and bundle results, covers reflow and accessibility, and documents RLS, request quotas, headers and Stripe handling. |
| 0015 | [Demo accounts, end-to-end purchases and CI](0015-demo-ci.md) | 2026-12-21 | Documents local-only test logins, repeatable seed, signed fixtures, hosted 4242 verification, shipping, refunds and GitHub Actions. |
| 0016 | [Storefront and studio UI review](0016-ui-review.md) | 2026-12-21 | Records the frontend-design rule, mobile and accessible control fixes, loading and empty states, and browser checks. |
| 0017 | [Seasonal campaign carousel](0017-hero-carousel.md) | 2026-12-21 | Covers generated photography, typed campaigns, responsive loading, accessible playback and layout checks. |
| 0018 | [Home navigation and campaign art direction](0018-editorial-header.md) | 2026-12-22 | Documents the overlay header, menu, inline search, four new campaigns, drag controls and responsive checks. |
| 0019 | [Light-only storefront and owner studio](0019-light-only.md) | 2026-12-22 | Records the owner decision, shared palette, initial rendering, removed controls and documentation corrections. |
| 0020 | [Storefront footer](0020-storefront-footer.md) | 2026-12-22 | Covers the shared signup, navigation, sharing links, payment badges and cropped serif signature with a one-time light sweep. |
| 0021 | [Checks by change type](0021-change-based-checks.md) | 2026-12-22 | Aligns the hard rules and Git workflow with the new UI, documentation and business logic check requirements. |
| 0022 | [Full footer wordmark and Stripe payment line](0022-footer-wordmark-fit.md) | 2026-12-22 | Documents the complete signature within shared gutters, the lock and payment text, and four responsive checks. |
| 0023 | [Outfit for the footer wordmark](0023-footer-outfit.md) | 2026-12-22 | Scopes Outfit to the bottom signature and reduces its responsive bottom padding by 25%. |
| 0024 | [Repeating footer wordmark shine](0024-wordmark-shine.md) | 2026-12-22 | Covers the five-second highlight cycle, off-screen pause and static reduced-motion fallback. |
| 0025 | [Shared storefront catalog images](0025-catalog-images.md) | 2026-12-22 | Explains reusable image states, crop handling, order thumbnails, motion and accessibility. |
| 0026 | [Shared storefront listings and filters](0026-catalog-listings.md) | 2026-12-22 | Covers product-type navigation, responsive grid controls, live drawer counts, promotion listings and the static shell fix. |
| 0027 | [Phone controls on the development network URL](0027-lan-phone-controls.md) | 2026-12-22 | Explains the exact development host list, HTTP guest tokens and touch verification over the LAN. |
