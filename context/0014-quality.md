# 0014 — Storefront quality and request safeguards

- Date: 2026-12-21
- Author: Codex
- Commit: see git log for message
- Related: [Catalog performance](0005-catalog-images-performance.md), [Payments](0008-stripe-checkout.md), [Marketplace](0013-marketplace.md)

## What changed (summary)

Measured home, Men, the Oxford Cotton Shirt and direct checkout in production mode. Fixed first-load layout shifts, improved image discovery and deferred code for guests. Added keyboard and viewport regression checks, server-enforced quotas, response headers and a bounded Stripe webhook reader.

## Why

Every route shifted when the consent prompt mounted. On the catalog pages the browser discovered the largest product image late. Anonymous visitors downloaded account code before needing it. Server Actions and autocomplete lacked coordinated application limits, and Stripe requests were buffered before checking their length.

## Details

### Before and after

Local production builds, baseline 00f314e, Chrome and Lighthouse 12.8.2, default mobile simulated throttling and fresh browser storage. Measurements are individual lab runs on the same development host. Checkout uses Buy now on the Oxford Cotton Shirt with a real variant, without submitting payment. Scores are performance, accessibility and SEO. Script transfer sums Lighthouse network requests of type Script, in KiB. Other byte totals include HTML, images, CSS, fonts and prefetches.

| Route | Scores before → after | LCP ms | CLS | Blocking ms | Script KiB | Total KiB |
| --- | --- | --- | --- | --- | --- | --- |
| Home | 52/100/100 → 66/100/100 | 4072 → 4432 | 0.158 → 0 | 1884 → 755 | 318 → 227 | 846 → 570 |
| Men | 58/98/92 → 78/100/100 | 3986 → 3963 | 0.158 → 0 | 1107 → 413 | 320 → 230 | 498 → 415 |
| Oxford Cotton Shirt | 58/100/92 → 70/100/100 | 4464 → 4047 | 0.158 → 0 | 841 → 644 | 328 → 269 | 519 → 460 |
| Direct checkout | 62/100/63 → 83/100/63 | 4006 → 1959 | 0.158 → 0 | 759 → 640 | 349 → 280 | 484 → 429 |

All four missed the performance target of 90. Accessibility exceeded 95 everywhere and all three indexable routes exceeded 95 for SEO. Only checkout met 2.5 seconds LCP. Home LCP regressed 360 ms despite cutting transfer by 276 KiB. The home trace attributes about 3.24 s of simulated LCP to render delay, with long tasks in page processing and React DOM. Category timing changed very little. The product trace also flagged initial server response latency. Rerun with several samples on deployment hardware before drawing conclusions about field performance. None of the final reports had Lighthouse run warnings.

The largest production chunk contained Three.js (923,007 bytes before compression) and was absent from all four mobile traces. Browser Supabase was split into a separate 263,916 byte chunk. React DOM was 234,628 bytes before compression and remained on the critical path. The next performance work should profile main-thread hydration and the remaining product-card dialog trees separately from server latency. Lighthouse and scratch JSON reports were kept in the ignored build directory. TypeScript excludes this directory so temporary tool dependencies cannot enter the build.


- The banner now renders in the server HTML. A short script in src/app/layout.tsx reads only the preference flag before paint to suppress the banner for returning users. CookiePreferences still controls the footer dialog. AuthForm uses per-form IDs so that labels and error descriptions stay unique while Next retains other auth screens. The initial page skips the route transition. Store pages use a focusable skip target, dual-colour keyboard focus, global reduced-motion overrides, a keyboard-dismissible mobile menu and a labelled search combobox. Listing adds a results heading. Loading and retry messages cover deferred cart panels, checkout sync failure, quota exhaustion and newsletter loading. Existing segment boundaries, empty cart/catalog states and 404 recovery links remain.
- ProductCard, Gallery and Collections adjust responsive source selection and prioritize the first listing and gallery images. Hero checks desktop motion, hardware and WebGL eligibility at idle. Both 3D components remain split via next/dynamic with SSR off. ShoppingSync defers the browser auth client, avoids refreshing an entirely new guest basket and preserves server sync for account and returning carts. Cart panels, guest validation and newsletter validation load on demand. Currency formatters are reused. Disabled speculative prefetch on high-fanout links. next.config.ts waits for metadata in the head on all user agents.
- GET /api/catalog returns only the published product list from getHome with a 30-second public HTTP cache. src/hooks/useCatalog.ts shares concurrent requests and supports retry. ShopPanel and RecentProducts request that list only when the user opens a shopping drawer or has opted-in browsing signals. Public deliveryDisplay uses the catalog tag for rates on the home and product pages. The pricing service still reads shipping directly. Product pair queries stream separately from the primary image.
- Reviewed public schema metadata, policy commands, RPC execution grants and authenticated profile write privileges. 38 of 38 existing public tables and 39 of 39 after migration had RLS enabled. Unconditional public SELECT predicates were for categories and collections. Profile UPDATE grants cover name, avatar and notification choices only. Service operations such as mail claims, order settlement and stock mutations are outside the anonymous RPC list. This metadata review cannot certify every policy combination.
- Reviewed Zod validation in src/server/actions and route handlers including delegated checks for slugs, review media, CSV, account operations and admin roles. Admin media now requires a bounded numeric Content-Length before parsing multipart input. The final Zod file limit still applies. Clients using chunked transfer must supply a known length.
- Applied supabase/migrations/20261221000100_request_limits.sql after rollback tests. Regenerated src/types/database.ts. The RLS table request_limits stores bucket, hits, expires_at and updated_at. Only service_role has application access. take_request(bucket_key, ceiling_count, window_seconds) uses a fixed window with an atomic conditional upsert. It removes at most 32 expired rows per call. Old rows can remain during inactivity.
- src/server/rateLimit.ts uses keyed digests scoped by operation. Configure TRUSTED_IP_HEADER only when a trusted proxy overwrites it with a single client IP and direct origin traffic is blocked. If absent or invalid, callers share one bucket per scope. Never use an arbitrary forwarded chain. One minute allows 12 auth attempts, 30 coupon attempts, 90 searches and 10 each for contact and newsletter. Database errors fail closed. Provider-side Supabase Auth and direct public catalog RPC traffic need their own gateway limits.
- Headers restrict framing, objects, base URLs, permissions, referrer disclosure and script attributes. Production excludes unsafe-eval. Next partial prerendering relies on inline bootstrap scripts. The policy permits inline scripts and styles, so continue escaping structured data and avoiding user-supplied markup.

## How it works (flow)

1. Validated auth, password change, callback, search, cart coupon, checkout coupon, newsletter and contact inputs pass through the service quota before the sensitive operation. GET /api/search returns 429 with Retry-After on denial. Actions return retryable errors.
2. POST /api/webhooks/stripe checks signature presence, JSON media type, declared size and actual stream bytes up to 1 MiB. Strict UTF-8 decoding preserves the signed text. Reject timestamps more than five minutes in either direction. Stripe's SDK verifies the signature before the existing Zod test-event envelope, provider checks and idempotent database transaction. Responses are not cached.
3. For browser verification use the production server, start from a clean guest session, use Tab and Escape, and repeat with stored preferences and reduced motion.

## How to test / verify

Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Set E2E_PRODUCTION to 1 and run pnpm e2e --workers=2. Mobile reflow checks cover home, Men, the shirt, empty checkout, FAQ, contact and size guide at 320, 360, 375, 390, 412, 768 and 1024 CSS pixels. Separate guest checkout tests exercise a populated checkout. See e2e/quality.spec.ts for keyboard, security headers, invalid webhook and overflow checks. tests/quality.test.ts and tests/webhook.test.ts cover quota keys, denial, oversized streams, missing signatures and signed clock skew. Run supabase/tests/request_limits.sql inside BEGIN and ROLLBACK. For Lighthouse run pnpm start, then audit /, /category/men, /product/oxford-cotton-shirt and the resulting /checkout?variant=… URL separately using mobile navigation mode.

## Known limitations / TODO

Lint, type checking, 106 unit tests and the production build passed. Playwright passed 43 checks and skipped one mobile-only test on desktop. The production Playwright server logged NEXT_STATIC_GEN_BAILOUT during background revalidation. Separate checks after expiry returned HTTP 200 with expected headings on home, category, product, shop, collection, checkout, login and FAQ without browser errors or a repeat warning. Monitor revalidation logs after deployment.

Keep checkout noindex, nofollow even though Lighthouse penalizes the page for being intentionally private. Confirm proxy header configuration before shared deployment. No real payments, customer emails or destructive security tests were performed. Authenticated owner workflows and device-specific assistive technology require additional manual QA.

## Notes for the next agent

Compare cold and warm runs on the deployed origin. Check that signed-in basket merging, preference changes, search throttling, hosted checkout redirects, image origin rules and test webhooks still work when changing headers or caching. Do not add nonces to static shells without revisiting partial prerendering.
