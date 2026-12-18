Superseded by: [0002-storefront-scaffold.md](0002-storefront-scaffold.md)

# 0001 — Project overview

- Date: 2026-12-18
- Author: Codex
- Commit: see git log for message
- Related: [Project rules](../AGENTS.md) and [context index](README.md)

## What changed (summary)

Created the context index and this first handoff for Fabrique, a clothing store with a customer storefront and a shop owner dashboard. The application remains the Create Next App starter.

## Why

Future contributors need a record of what is available today and which features still need implementation.

## Details

The starter uses Next.js 16.5.3, React 19.3.1, TypeScript, Tailwind CSS and ESLint. Routes currently live in `app/`, static assets in `public/` and handoff records in `context/`. The repository has a package-lock.json. The project standard is pnpm.

The planned layout follows section 4 of AGENTS.md.

- `src/app/` will contain storefront and account route groups, protected admin pages and API handlers.
- `src/components/` will hold shared and feature UI using shadcn/ui, Radix, Framer Motion and React Three Fiber with Drei.
- `src/server/` will hold typed queries, services and actions. `src/lib/` will contain integration clients and utilities.
- `src/schemas/`, `src/store/`, `src/types/` and `src/hooks/` will hold Zod schemas, Zustand state, types and hooks. Forms will use React Hook Form.
- `supabase/migrations/` and `supabase/seed.sql` will define the Postgres schema, security policies and demo data. Supabase will also provide authentication and storage.
- `tests/` and `e2e/` will contain Vitest and Playwright coverage.

This setup adds no database objects, APIs, webhooks, UI routes or environment variables. The planned environment names are `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY` and `EMAIL_FROM`. Keep values in local or hosting environment settings.

## How it works (flow)

Today, Next.js serves the starter page at `/`. In the planned checkout, the server validates variant IDs, quantities and any coupon, then calculates totals from Postgres. A verified, deduplicated Stripe webhook confirms payment. A database transaction adjusts inventory and Resend delivers the confirmation. Admin operations require middleware protection and a server-side role check.

## How to test / verify

Open the overview from the index and check the links. With dependencies installed, run `pnpm dev` and open http://localhost:3000. Run `pnpm lint` and `pnpm exec tsc --noEmit` for the available static checks. Build with `pnpm build` and serve the production build with `pnpm start`. A Node host can use those build and start commands. No deployment target has been selected.

## Known limitations / TODO

The starter lacks the required `typecheck` and `test` scripts. Add them and configure Vitest and Playwright during application setup. The full pre-push sequence is `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.

## Notes for the next agent

The owner overrode the co-author file instructions in sections 8 and 10 of AGENTS.md for this repository. Leave attribution to Codex's automatic commit behavior. Do not create `.github/CODEX_COAUTHOR` or supply a custom email.

Read the latest index entries before starting work. Record stack changes in a new decision record. Keep server credentials private and enable row-level security on every table. Use Stripe test mode during development.
