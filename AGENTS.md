# AGENTS.md — Fabrique

> Read this file fully before doing anything. It is the source of truth for how to work in this repo.
> Then read `/context/README.md` and the **highest-numbered files** in `/context/` to learn the current state of the project. Do not scan the whole codebase to understand it; the context folder exists so you don't have to.

---

## 1. Project

**Fabrique** is a premium, client-demo-ready **clothing e-commerce platform** with two sides:

1. **Storefront** (customers): browse, search, filter, wishlist, cart, checkout, track orders, returns, reviews.
2. **Admin panel** (shop owner): manage orders, payments/refunds, products, inventory, customers, coupons, reviews, analytics.

Quality bar: it must feel like a real Amazon/Zara-grade product — fast, accessible, polished, with tasteful **3D design and motion**. It will be shown to paying clients, so no placeholder junk, no broken flows, no `lorem ipsum` left in finished screens.

## 2. Tech stack (do not change without writing a decision record in `/context`)

| Area | Choice |
|---|---|
| Framework | Next.js (App Router, latest stable), React Server Components first |
| Language | TypeScript, `strict: true`, no `any` unless justified in a comment |
| Styling | Tailwind CSS + shadcn/ui (Radix) + `class-variance-authority` |
| Motion / 3D | Framer Motion, React Three Fiber + `@react-three/drei` (+ GSAP only if needed) |
| Backend / DB / Auth / Storage | **Supabase** (Postgres, Auth, Storage, RLS, SQL migrations in `supabase/migrations`) |
| Payments | **Stripe** (Checkout or Payment Element, webhooks, refunds) |
| State | Zustand for cart/UI state; server state via RSC + Server Actions / Route Handlers |
| Forms / validation | react-hook-form + Zod (shared schemas for client and server) |
| Email | Resend (order confirmation, shipped, refund) |
| Tests | Vitest (unit), Playwright (e2e for critical flows) |
| Tooling | ESLint, Prettier, Husky + lint-staged, `pnpm` |

> Why Supabase and not Appwrite: orders, order items, inventory, coupons and payments are relational and need transactions, constraints, joins and row-level security. Postgres handles this far better than a document store.

## 3. Hard rules (never break)

1. **Never commit secrets.** Only `.env.example` (with empty/dummy values) is committed. Real keys live in `.env.local` / hosting env.
2. **Never trust the client for money.** Prices, totals, discounts, shipping and tax are **always recalculated on the server** from the database. The client only sends product variant IDs + quantities + coupon code.
3. **Stripe webhooks are the source of truth for payment status.** Verify the signature, make handlers **idempotent** (store processed `event.id`), and update order/payment state only from webhooks.
4. **Admin routes are protected twice**: middleware + server-side role check in every admin Server Action / Route Handler. Roles live in `profiles.role` (`customer` | `admin`). Never rely on hiding UI.
5. **Row Level Security ON for every table.** Customers can only read/write their own rows. Admin access goes through role-checked policies or the service role on the server only.
6. **Service-role key and Stripe secret key are server-only.** Never import them in client components. Never prefix them with `NEXT_PUBLIC_`.
7. **Stock changes happen in a DB transaction / RPC** (decrement on paid, restore on cancel/refund) to avoid overselling.
8. **Validate every input with Zod** on the server, even if the client already validated.
9. No destructive git operations: **no force push, no history rewrite, no deleting branches** unless the owner says so.
10. Do not leave the project in a broken state. Before every push, all checks required for the change under §8 must pass.

## 4. Repository layout

```
/
├─ AGENTS.md
├─ context/                 # Handoff docs (see §7) — MUST be updated on every change
│  ├─ README.md             # Index of all context files
│  └─ 0001-....md ...
├─ supabase/
│  ├─ migrations/           # Timestamped SQL migrations (never edit applied ones; add new)
│  └─ seed.sql
├─ src/
│  ├─ app/
│  │  ├─ (store)/           # Public storefront routes
│  │  ├─ (account)/         # Authenticated customer routes
│  │  ├─ admin/             # Owner dashboard (protected)
│  │  └─ api/               # Webhooks (stripe) and route handlers
│  ├─ components/
│  │  ├─ ui/                # shadcn primitives
│  │  ├─ store/  admin/  3d/  shared/
│  ├─ lib/                  # supabase clients, stripe, utils, constants
│  ├─ server/               # Server-only code: actions, services, queries
│  ├─ schemas/              # Zod schemas
│  ├─ store/                # Zustand stores
│  ├─ types/
│  └─ hooks/
├─ tests/ (unit)   e2e/ (playwright)
└─ .env.example
```

Keep files small and single-purpose. Business logic belongs in `src/server/*`, not in components.

## 5. Feature scope (build all of this over time)

**Storefront**
- Home with 3D hero, featured collections, new arrivals, bestsellers, banners
- Category/collection pages, **filters** (size, color, price, brand, rating, availability), **sort**, pagination/infinite scroll
- **Search** with autocomplete, typo tolerance (Postgres FTS + `pg_trgm`), recent searches
- Product page: image gallery with zoom, **3D/360° viewer**, variants (size/color) with live stock, size guide, delivery estimate, highlights, **reviews & ratings** (with photos, verified-purchase badge, helpful votes), **Q&A**, related items, recently viewed
- Wishlist, cart (drawer + page), **Buy Now**, save for later, coupon codes, free-shipping progress bar
- Checkout: guest or logged in, saved addresses, shipping methods, Stripe payment, order summary, order confirmation page + email
- Account: profile, addresses, order history, **order tracking timeline**, invoices (PDF), returns/refund requests, wishlist, reviews
- Auth: email/password, magic link, Google OAuth, password reset
- Newsletter, back-in-stock notify, SEO (metadata, OG, sitemap, JSON-LD), PWA-friendly, light-only interface, fully responsive, WCAG AA accessibility, loading skeletons, empty/error states

**Admin panel (`/admin`)**
- Dashboard: revenue, orders, AOV, conversion, top products, low-stock alerts, charts
- **Orders**: list with filters/search, detail view, status workflow (`pending → paid → processing → shipped → delivered`, plus `cancelled`, `refunded`, `return_requested`), add tracking number, print invoice/packing slip, internal notes, bulk actions
- **Payments**: Stripe payment status per order, **full/partial refunds**, failed payments, payout/transaction view, CSV export
- Products: CRUD, variants, images upload, SEO fields, draft/published, bulk import/export CSV
- Inventory: stock per variant, adjustments with reason log, low-stock thresholds
- Customers: list, order history, lifetime value, block/unblock
- Coupons & promotions, shipping rates/zones, tax settings
- Reviews/Q&A moderation, return requests handling
- Store settings (name, logo, currency, contact, emails)
- Audit log of admin actions

## 6. Design & UX standards

For any UI work, read and follow .agents/skills/frontend-design/SKILL.md first.

- Use a light-only palette with white or warm off-white page surfaces throughout the storefront and admin. Keep text legible over campaign photography.
- Professional, editorial, premium fashion look: generous whitespace, strong typography (one display + one body font via `next/font`), restrained palette with a single accent, consistent spacing scale and radius tokens in Tailwind config.
- **3D / effects (use with taste, never at the cost of usability):**
  - Hero: React Three Fiber scene (e.g. floating fabric/cloth shader or rotating garment model) with mouse-parallax
  - Product page: `.glb` model viewer or 360° spin, with image fallback
  - Subtle 3D tilt on product cards, scroll-triggered reveals, smooth page transitions
  - **Performance rules:** lazy-load all 3D with `next/dynamic` (`ssr: false`), use `Suspense` + skeleton, compress models (Draco/meshopt), respect `prefers-reduced-motion`, auto-fallback to static images on low-power/mobile devices
- Lighthouse targets: Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95 on key pages.
- Use `next/image`, route-level code splitting, streaming + Suspense, caching with proper revalidation tags.
- Every list/page needs loading, empty, and error states. Every form needs inline validation and success/failure feedback (toasts).

## 7. Context folder protocol (MANDATORY after every change)

Goal: a new agent can understand the whole project by reading `/context` only.

**After every meaningful change** (feature, fix, refactor, schema change, config change), create a **new** file:

```
context/NNNN-short-kebab-title.md
```

- `NNNN` = next sequence number, zero-padded to 4 digits (`0001`, `0002`, …). Check the highest existing number first. Never reuse or skip numbers.
- **Never rewrite history.** Old files are not edited, except to add a line `Superseded by: NNNN-xxx.md` at the top when a later file changes the facts.
- Update the index table in `context/README.md` (number, title, date, one-line summary).
- File `0001-project-overview.md` is created on first run: purpose, stack, architecture, folder map, env vars (names only), how to run/test/deploy.

**Every context file uses this template (write descriptively, in plain English, no vague one-liners):**

```md
# NNNN — <Title>

- Date: YYYY-MM-DD
- Author: Codex
- Commit: <short hash or "see git log for message">
- Related: <links to earlier context files>

## What changed (summary)
## Why
## Details
- Files/folders added or modified (with the purpose of each)
- Database changes (tables, columns, policies, RPCs, migration file names)
- API / Server Actions / webhooks added or changed (inputs, outputs, auth rules)
- UI routes/components added, and how they behave
- Env vars added (names only, never values)
## How it works (flow)
Step-by-step description of the data/control flow, e.g. checkout → Stripe → webhook → order paid → stock decrement → email.
## How to test / verify
## Known limitations / TODO
## Notes for the next agent
Gotchas, decisions, things not to break.
```

A change is **not done** until its context file exists.

## 8. Git workflow (MANDATORY after every change)

1. Work on `main` for small solo changes (or a `codex/<slug>` branch for large features, then merge to `main`). Never force push.
2. Before committing, choose checks by what the change affects. The required context entry does not change the classification.
   - **Frontend/UI only** (components, styles, layouts, images or copy): run only `pnpm lint`, `pnpm typecheck` if the script exists, and `pnpm build`. The build also checks types. Skip unit and end-to-end tests, including scripts that start them indirectly.
   - **Business logic** (pricing, coupons, cart, checkout, payments/webhooks, refunds, stock, auth, admin server actions, database migrations or API routes): run `pnpm lint`, `pnpm typecheck` if available, `pnpm test`, `pnpm build` and `pnpm e2e`. Run the full suite only for business logic changes, including changes that also touch UI or documentation.
   - **Docs-only or context-only**: skip unit and end-to-end tests. Verify the text, links and context index.
   - Record the checks run and the reason for any skipped tests in the new context file. For UI-only changes, explicitly say that unit and end-to-end tests were skipped because the change was UI-only. Fix any required check that fails before pushing.
3. Commit using **Conventional Commits**. Keep the default `Co-authored-by` trailer that Codex adds automatically so it shows on GitHub. Do **not** invent a custom name/email and do **not** create any `CODEX_COAUTHOR` file. If the trailer is missing from a commit, do not ask the owner; just proceed.
   ```
   feat(cart): add persistent cart drawer with coupon support

   <short body explaining what and why>
   ```
4. Include the new `context/NNNN-*.md` file and the updated `context/README.md` **in the same commit**.
5. `git push` immediately after committing. If the push fails (auth, conflict), report the exact error to the owner; do not hide it or work around it destructively.
6. One logical change per commit. Small, frequent commits are preferred over giant ones.

## 9. Coding conventions

- Server Components by default; add `"use client"` only where interactivity is required.
- Mutations through Server Actions or Route Handlers with Zod validation + auth check + typed result `{ ok: true, data } | { ok: false, error }`.
- Database access only through typed helpers in `src/server`. Generate DB types with `supabase gen types typescript` and commit them.
- Money stored as **integer minor units** (e.g. paise/cents) + ISO currency code. Never floats.
- Naming: components `PascalCase.tsx`, utilities `camelCase.ts`, routes `kebab-case`.
- No dead code, no commented-out blocks, no `console.log` in committed code.
- Write unit tests for pricing, coupon, stock and webhook logic; Playwright e2e for: browse → add to cart → checkout (Stripe test mode) → admin sees order → admin refunds.
- Add seed data (realistic clothing products, images, categories, reviews) so demos look real.

## 10. Environment & setup

`.env.example` must list (names only):

```
NEXT_PUBLIC_SITE_URL=
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
STRIPE_SECRET_KEY=
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=
STRIPE_WEBHOOK_SECRET=
RESEND_API_KEY=
EMAIL_FROM=
```

Owner setup notes (for the human, not the agent):
- **Codex shown on GitHub:** nothing to set up. Codex adds its own co-author trailer on commits automatically.
- Give the agent environment push access (GitHub token / SSH key with write access to the repo).
- Use Stripe **test mode** keys during development; `stripe listen --forward-to localhost:3000/api/webhooks/stripe` for local webhooks.

## 11. Working style

- If a task is ambiguous, make the most sensible professional choice, document it in the context file, and continue. Ask the owner only when blocked (missing credentials, business decision with money/legal impact).
- Finish what you start: a feature includes UI, validation, error states, tests, seed data, and the context file.
- At the end of every task, reply with: what was done, files touched, how to verify, and the commit hash.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
