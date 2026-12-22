# 0021 — Checks by change type

- Date: 2026-12-22
- Author: Codex
- Commit: see git log for message
- Related: [Storefront footer](0020-storefront-footer.md)

## What changed (summary)

The owner changed the pre-commit and push requirements. AGENTS.md §3 rule 10 now refers to the checks in §8. The workflow distinguishes presentation, documentation and business logic.

## Why

A change to typography, spacing or copy should not require a database, browser suite or payment fixtures. Business changes still need full verification.

## Details

- Updated AGENTS.md and the context index. No changes to CI, scripts, hooks, application code, routes, components, database, APIs, webhooks or environment variables in this documentation commit.
- A UI-only change requires `pnpm lint`, `pnpm typecheck` when available and `pnpm build`. Skip unit and end-to-end tests because the change is UI-only.
- For business logic, also run `pnpm test` and `pnpm e2e`. This includes pricing, coupons, cart, checkout, payments and webhooks, refunds, stock, auth, admin server actions, migrations and API routes.
- Documentation-only and context-only changes skip unit and end-to-end tests.

## How it works (flow)

Review the diff before choosing commands. A change that affects business logic takes the full path even when it includes interface changes. Adding the required handoff does not change the classification. Record the checks and why any tests were skipped.

## How to test / verify

Reviewed §3 and §8 together, checked the index and related file links, and ran `git diff --check`. Unit and end-to-end tests were skipped for this docs-only update. The preceding UI-only footer change records lint, typecheck and build separately, including the timing of the policy change.

## Known limitations / TODO

The change governs the local agent workflow. Existing GitHub Actions may still run checks on push.

## Notes for the next agent

Check what a component does before classifying it. Changing how a cart button looks is UI-only. Changing how it updates quantities affects cart logic. Avoid convenience scripts that launch tests when only a build is needed.
