Superseded by: [0003-supabase-commerce.md](0003-supabase-commerce.md)

# 0002 — Fabrique project overview and storefront scaffold

- Date: 2026-12-18
- Author: Codex
- Commit: see git log for message
- Related: [Initial project overview](0001-project-overview.md)

## What changed (summary)

Fabrique is a clothing storefront and a future shop management dashboard. The starter now renders a responsive fashion editorial at `/`. Visitors can explore the collection story, read about materials, change themes and see the empty cart state. This is the first shared layout for future shopping pages.

## Why

Storefront pages need a consistent visual language, keyboard navigation and feedback before checkout and account services are introduced. The scaffold also provides reproducible local checks for contributors.

## Details

- The root README covers setup. The pnpm lockfile replaces the npm lockfile. ESLint, Prettier, Husky and lint-staged check changed files. Next.js starter feedback is disabled to preserve project instructions.
- Next.js App Router, React, strict TypeScript and Tailwind CSS 4 run from `src/`. The `@/` import alias points there. The root layout loads Libre Caslon Display and DM Sans through next/font. Tailwind's CSS theme in `src/app/globals.css` defines semantic colors, spacing, radii and font utilities.
- `components.json` configures shadcn/ui. The button in `src/components/ui/` uses Radix Slot, class-variance-authority and the class merging helper in `src/lib/utils.ts`. Shared providers in `src/components/shared/` mount next-themes and Sonner. Store components in `src/components/store/` include the header, Radix story dialogs and footer.
- `src/app/(store)/` holds the home route, layout, loading skeleton and retry boundary. Next Image serves the generated campaign photograph in `public/coast.png`. The account route group, admin and API folders have no public endpoints yet. Admin and 3D component folders reserve space for future work.
- `src/lib/supabase/` is reserved for clients. `src/server/` separates actions, services and queries. Schemas, stores, types and hooks have their own directories. Future forms use React Hook Form and Zod. Zustand will hold cart and UI state. Framer Motion and React Three Fiber with Drei are planned for motion and 3D.
- `supabase/migrations/` and `supabase/seed.sql` reserve the database layout. No tables, policies, migrations, seed rows, API handlers, Server Actions or webhooks are active.
- `.env.example` lists NEXT_PUBLIC_SITE_URL, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY, STRIPE_SECRET_KEY, NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET, RESEND_API_KEY and EMAIL_FROM. No credentials are needed to run this scaffold. Keep actual values in ignored `.env.local` or hosting settings.

## How it works (flow)

The root layout supplies fonts and theme context. The store layout wraps server-rendered page content in navigation and a footer. Client controls open accessible dialogs, change the persisted theme and show notifications. The initial theme follows the device preference.

Future checkout will validate requests on the server, price items from Supabase Postgres and rely on verified, idempotent Stripe events to confirm payment. Stock updates belong in a database transaction. Resend will deliver transactional email. Enforce RLS and check admin roles in middleware and every privileged server operation.

## How to test / verify

1. Use Node.js 22.12 or newer in the 22.x series and pnpm 10.34.5. Run `pnpm install --frozen-lockfile` in the repository root. The prepare script sets up Husky.
2. Run `pnpm dev` and open http://localhost:3000. Allow network access to Google Fonts for initial compilation. Check the menu at mobile widths, open a story and press Escape. Toggle the theme and reload.
3. Run `pnpm lint && pnpm typecheck && pnpm test && pnpm build`. Type checking generates route types before invoking TypeScript. Vitest reads `tests/`.
4. Run `pnpm exec playwright install chromium --only-shell` once, then `pnpm e2e`. Playwright runs `e2e/` on desktop and mobile Chromium using port 3100.
5. For deployment on a Node host, install locked dependencies, run `pnpm build` and serve with `pnpm start`. No hosting provider has been selected.

## Known limitations / TODO

Search and account buttons show availability notices. Cart feedback reflects an empty cart. There is no live product inventory, authentication, payment processing or admin access yet. Add commerce tests alongside those features.

## Notes for the next agent

Keep the store layout separate from admin routes. Preserve the initial overview as history and add the next numbered record when behavior changes. Use the default automatic attribution only, as specified by the owner.
