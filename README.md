# Fabrique

Fabrique is a clothing storefront and owner dashboard built with Next.js App Router, TypeScript, Tailwind, Supabase, Stripe Checkout and Resend. Prices are in INR and include tax. Payments run in Stripe test mode only.

## Start a local demo

Install Node.js 22.12 or newer in the 22.x line, pnpm 10.34.5 and Docker Desktop with Linux containers. Start Docker first. Run these commands from the repository root.

```sh
pnpm install --frozen-lockfile
pnpm exec supabase start
pnpm demo:seed
pnpm demo:dev
```

Open [Fabrique](http://127.0.0.1:3000) and sign in at [/login](http://127.0.0.1:3000/login). The [demo accounts and test checklist](context/0015-demo-ci.md) include the local customer and owner credentials. Keep this stack on a private development machine. Never deploy the demo logins.

The first start pulls database images, applies migrations and loads the catalog. The first build needs internet access for Google Fonts. `demo:seed` replays the catalog and provisions local Auth accounts. `demo:dev` also runs the seed and supplies local Supabase settings to Next. Neither uses the hosted database. Payment and outbound email need separate configuration below. Stop the local database with `pnpm exec supabase stop`.

## Environment

For a separate Supabase project, copy `.env.example` to `.env.local` and run `pnpm dev`. Keep environment files out of Git. Set the public values before building.

| Variable                           | Purpose                                                                                                |
| ---------------------------------- | ------------------------------------------------------------------------------------------------------ |
| NEXT_PUBLIC_SITE_URL               | Exact origin, including protocol and port, for callbacks, previews and checkout returns                |
| NEXT_PUBLIC_SUPABASE_URL           | Supabase project API URL                                                                               |
| NEXT_PUBLIC_SUPABASE_ANON_KEY      | Public project anon key                                                                                |
| SUPABASE_SERVICE_ROLE_KEY          | Server-only service role key from the same project                                                     |
| STRIPE_SECRET_KEY                  | Server-only sandbox secret beginning with `sk_test_`                                                   |
| NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY | Matching sandbox publishable key beginning with `pk_test_`                                             |
| STRIPE_WEBHOOK_SECRET              | Signing secret from the local CLI listener or the deployed webhook endpoint                            |
| RESEND_API_KEY, EMAIL_FROM         | Server credentials and verified sender for confirmation, shipping and refund mail                      |
| CRON_SECRET                        | Random server-only bearer token for the notification job                                               |
| TRUSTED_IP_HEADER                  | Optional single-IP header overwritten by your trusted proxy. Without it each operation shares a quota. |

## Supabase setup

Use a dedicated test project. For an existing project, review pending migrations before applying them. Keep production data separate from demo data.

```sh
pnpm exec supabase login
pnpm exec supabase link --project-ref YOUR_PROJECT_REF
pnpm exec supabase db push --dry-run
pnpm exec supabase db push
```

The migrations create the tables, storage buckets, RLS policies, roles and transactional functions. To populate an empty test catalog, run [seed.sql](supabase/seed.sql) in its SQL editor. This SQL does not create Auth users. Use the Auth dashboard to create and confirm a private owner account, verify its UUID, then run the following with that UUID in the SQL editor.

```sql
update public.profiles set role = 'admin' where id = 'REPLACE_WITH_VERIFIED_OWNER_UUID';
```

Set the Auth site URL to the app origin. Allow `/auth/callback` and `/auth/callback?flow=reset` on that origin for email links and recovery. For Google login, enable the Google provider in Supabase and register its provider callback URL in Google Cloud. See [Supabase local development](https://supabase.com/docs/guides/local-development/overview).

## Stripe and email

1. Use the same Stripe sandbox for the CLI and API keys. Enable card payments and confirm INR support. Install the [Stripe CLI](https://docs.stripe.com/stripe-cli) and run `stripe login`.
2. In a separate terminal, run `stripe listen --forward-to localhost:3000/api/webhooks/stripe` and keep it open. Put its signing secret in `.env.local` with the test keys. Configure Resend with a verified sender and use a controlled recipient for manual email testing.
3. Run `pnpm stripe:verify`. It checks environment presence, creates an unpaid hosted test session and expires it. It does not test webhook delivery or send mail. Restart the app after changing keys.
4. Use [Stripe's test card](https://docs.stripe.com/testing) `4242 4242 4242 4242`, a future expiry and any three-digit test CVC. Never enter a real card. Wait for the signed event to mark the order paid. Follow the [manual checklist](context/0015-demo-ci.md) for inventory and refunds.

## Tests and CI

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm exec playwright install chromium
pnpm e2e
```

The build and regular Playwright suite use your configured environment. The regular suite starts Next on port 3100 and omits the provider journey. Use the following to test against local Supabase with no hosted database credentials.

- `pnpm demo:test` seeds, builds and runs desktop and mobile Playwright. The desktop purchase uses a local Stripe API fixture, signed webhooks and a mail capture server. Only ports 3100 and 3199 are used by the app and provider fixtures.
- `pnpm demo:hosted` builds and runs only the real Stripe sandbox journey. Start the CLI listener first and stop any app using port 3000. Keep 3199 free for local email capture. The test places and refunds a real sandbox order. Stripe may require manual interaction in some environments.
- Both demo commands build with local public settings. Rebuild before switching to a different deployment. For a failed run, check the customer cart and pending orders before retrying.
- [GitHub Actions](.github/workflows/ci.yml) runs lint, type checking, unit tests and the seeded production build with Playwright on pull requests and pushes to main. The workflow uses disposable local services without repository payment or database secrets.

## Deploy a test site on Vercel

1. Import the repository in [Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs) as a Next.js project. Use Node 22, the pnpm lockfile and the default Next.js build. Apply migrations separately.
2. Configure the variables above for the intended environment. Set the exact HTTPS origin, update Supabase Auth redirects, and redeploy when public variables change. Keep preview projects isolated. Never set fixture switches on Vercel.
3. In the Stripe sandbox, register `https://YOUR_DOMAIN/api/webhooks/stripe` with its own signing secret. Subscribe to `checkout.session.completed`, `checkout.session.expired`, `payment_intent.succeeded`, `payment_intent.payment_failed`, `charge.refunded`, `refund.created`, `refund.updated`, `refund.failed`, `charge.updated` and charge dispute events. Verify successful delivery in Stripe.
4. For scheduled email, set GitHub Actions variable `SITE_URL` to the HTTPS origin and secret `CRON_SECRET` to match Vercel. The [notification workflow](.github/workflows/notifications.yml) runs every 15 minutes. Review sender settings and demo legal copy before showing the site publicly.

## Five-minute client walkthrough

- Start on the home page. Show the collection, search for “Oxford”, compare two pieces and save a favourite.
- Move the Oxford Cotton Shirt in Sky blue, size M, from wishlist to cart. Apply FABRIQUE20 to the ₹2,499 seeded shirt and show the ₹1,999.20 total with free standard delivery. Switch to express and back.
- Check out with a fresh test customer or guest email you control. Use the test card, confirm the receipt and show tracking in the customer account for a signed-in purchase.
- In a second browser profile, sign in as the owner. Find the order by ID, start processing, save tracking and mark it shipped.
- Review the payment, issue a full test refund with stock restoration, then show the refund history and replenished inventory. The demo does not dispatch a parcel.

See the [context index](context/README.md) for the architecture, security decisions and known limitations.
