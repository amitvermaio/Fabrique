# 0010 — Owner dashboard and order fulfillment

- Date: 2026-12-20
- Author: Codex
- Commit: see git log for message
- Related: [Pricing settings](0007-cart-and-pricing.md), [Stripe checkout](0008-stripe-checkout.md), [Customer account](0009-customer-account.md)

## What changed (summary)

The owner can monitor sales and stock at /admin, search and fulfill orders, print documents and inspect activity. The responsive studio also houses the existing delivery and coupon settings. No admin credentials or permanent test orders were created.

## Why

Fulfillment needs current payment and stock information, a private place for operational notes and a durable record of who made each change. The order state machine belongs beside the stock transactions so concurrent staff cannot ship or restore the same order twice.

## Details

- src/app/admin and src/components/admin provide navigation, breadcrumbs, a mobile dialog, Ctrl/Cmd+K page filtering and order search, theme switching, loading and error boundaries, dashboard, orders, detail, audit and settings. Navigation prefetch is disabled on staff links to avoid recording speculative reads.
- The existing proxy checks the JWT and profiles.role on /admin and descendants. The layout and server queries independently check the authenticated user and role via adminSession. Each mutation and document handler repeats the check. Service credentials stay in server code.
- src/server/queries/owner.ts handles Supabase reads. src/schemas/admin.ts validates request data, action commands and analytics. src/lib/admin.ts handles display, metric arithmetic, sorting and CSV quoting. src/server/actions/owner.ts returns typed success or failure, initiates provider work and revalidates views.
- supabase/migrations/20261220000500_owner_orders.sql was tested in a rollback transaction and applied to the connected database. src/types/database.ts was regenerated. order_notes contains the order, author, private body and timestamps. RLS permits staff reads only. Writes go through admin_change_orders. New indexes support recent orders, payments, audit and note access. product_variants.low_stock_threshold defaults to five.
- admin_metrics accepts 7, 30 or 90 days including today in India. It groups INR orders by creation day. Orders include incomplete checkouts. Net revenue is captured payment amount less successful refunds, attributed to the original order date. AOV divides this by captured orders. Checkout conversion divides captured attempts by checkout attempts. New customers count customer profiles created in the window. Product ranks group by snapshot name, count units and report gross line amounts on orders with positive net receipts. Low stock shows up to eight published variants at or below their individual thresholds.
- /admin/orders uses admin_order_rows with partial text search across order ID, email, recipient, tracking, product and SKU. Filters include status, latest payment, inclusive IST dates and rupee totals converted to paise. Server sorting uses a stable ID tie-breaker and 20 rows per page. /admin/orders/export streams all matching rows in batches of 500, with UTC timestamps, integer amounts, currency and spreadsheet formula escaping.
- /admin/orders/[id] shows the checkout shipping snapshot, customer, line items, totals, Stripe identifiers, refunds, tracking, history and private notes. /print?doc=invoice requires a captured payment. /print?doc=packing uses the same src/server/invoice.ts PDF layout with quantities and SKU in place of prices. Both responses are private and uncached.
- admin_read records staff views, exports and document requests. /admin/audit lists the latest entries with actor, action, subject and time. Existing pricing triggers audit settings writes. Order changes write actor, target, operation, previous status and batch size in the same transaction. Note bodies stay out of audit details.
- No new environment variables. The existing Stripe test key, Resend sender and key, scheduled notification secret and Supabase credentials apply.

## How it works (flow)

1. Select one order or several on the same page. The UI offers shared transitions. changeOrders validates the role, UUIDs and operation. admin_change_orders verifies the role again and locks up to 50 orders in ID order. A stale state, missing row or invalid transition rolls back the entire batch.
2. Stripe alone confirms pending → paid. Staff move paid → processing, save a tracking number and optional HTTPS link, then mark shipped → delivered. Existing triggers maintain the timeline. Staff can append private notes independently.
3. Shipping creates a delivery notice for guests or enriches the registered customer's existing notice. account_notifications.shipment distinguishes these records and allows a null user for guest shipments. src/server/accountMail.ts calls service-only claim_updates with changed IDs, leases up to ten eligible notices and sends through Resend with a stable idempotency key. Registered users need a confirmed email and delivery alerts enabled. The existing claim_account_mail wrapper and scheduled POST /api/notifications/send pick up remaining or failed notices after lease expiry within the 24-hour window.
4. Cancelling a paid or processing order calls restore_stock transactionally. Only debited inventory can be restored. Cancellation does not issue money or change payment status. Review captured funds separately in Stripe. A later full-refund webhook cannot restore stock twice. For open pending sessions the action logs an expiry request, asks Stripe to expire the session and leaves reservation release to the existing webhook and expiry logic.

## How to test / verify

- Run pnpm lint, pnpm typecheck, pnpm test and pnpm build. Run pnpm e2e with E2E_PRODUCTION=1 after the build. tests/admin.test.ts covers filters, CSV, calculations, role checks, invalid commands and shipping mail failure. e2e/admin.spec.ts checks anonymous redirects including downloads.
- On a seeded database run supabase/tests/owner_orders.sql between BEGIN and ROLLBACK in a single privileged test session. The fixtures exercise both roles, guest and account shipments, metrics, filtering, failed transitions, private notes, audit entries and repeat cancellation.
- Sign in with an existing admin account. Switch all date ranges, inspect daily values with arrow keys, try the command palette and theme, filter orders and compare the CSV. Use Stripe test orders for shipment and cancellation. Check customer tracking, stock, the PDFs, audit entries and notification delivery with a test mailbox.

## Known limitations / TODO

Checkout conversion measures payment completion. Visitor analytics and separate billing addresses are unavailable. Refund issuance is outside this panel. The test environment has no live provider calls in the automated checks. Configure Stripe test credentials and Resend plus the scheduled notification worker for end-to-end delivery. Large CSV exports use multiple queries and can reflect concurrent changes.

## Notes for the next agent

Keep staff notes separate from customer-readable orders. Keep all new order operations inside the guarded transaction and extend both command validation and SQL tests. Never set payment state from a dashboard button. Monitor shipping email retries independently of the committed order state.
