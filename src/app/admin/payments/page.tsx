import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge, Pager } from "@/components/admin/Report";
import { RefundButton, Resync } from "@/components/admin/PaymentControls";
import { paymentFilters, paymentParams } from "@/schemas/payments";
import { payments } from "@/schemas/admin";
import { paymentPage, paymentPageSize } from "@/server/queries/payments";
import { comparePayment } from "@/lib/payments";
import { title, stamp } from "@/lib/admin";
import { money } from "@/lib/catalog";
export default async function Payments({
  searchParams,
}: PageProps<"/admin/payments">) {
  const f = paymentFilters.parse(await searchParams);
  const {
    rows,
    total,
    summary: { gross, returned },
  } = await paymentPage(f);
  const url = "/admin/payments?";
  const query = paymentParams(f);
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">Payments</h1>
        <Button asChild variant="outline">
          <a href={"/admin/payments/export?" + query} download>
            <Download />
            Export CSV
          </a>
        </Button>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted-foreground">
          All INR transactions · IST · Net before processing fees
        </p>
        <nav
          aria-label="Revenue period"
          className="flex rounded-md bg-muted p-1"
        >
          {(["7", "30", "90"] as const).map((days) => (
            <Link
              key={days}
              prefetch={false}
              className="rounded px-4 py-3 hover:underline underline-offset-4 aria-[current]:bg-background"
              aria-current={
                !f.from && !f.to && days === f.days ? "page" : undefined
              }
              href={
                url +
                paymentParams({
                  ...f,
                  days,
                  from: undefined,
                  to: undefined,
                  page: 1,
                })
              }
            >
              {days} days
            </Link>
          ))}
        </nav>
      </div>
      <dl className="grid gap-3 sm:grid-cols-3">
        {Object.entries({
          "Gross payments": gross,
          "Refunds issued": returned,
          "Net revenue": gross - returned,
        }).map(([label, value], i) => (
          <div
            className={
              "rounded-lg p-5 " +
              (i === 2 ? "bg-accent text-accent-foreground" : "bg-muted")
            }
            key={label}
          >
            <dt>{label}</dt>
            <dd className="mt-4 text-2xl tabular-nums">
              {money(value, "INR")}
            </dd>
          </div>
        ))}
      </dl>
      <nav
        className="flex flex-wrap gap-x-6 border-b"
        aria-label="Payment views"
      >
        {(["all", "issues", "reconcile"] as const).map((view, i) => (
          <Link
            prefetch={false}
            key={view}
            href={
              url + paymentParams({ ...f, view, page: 1, status: undefined })
            }
            className="py-3 text-muted-foreground hover:text-foreground aria-[current]:border-b-2 aria-[current]:border-accent aria-[current]:text-foreground"
            aria-current={view === f.view ? "page" : undefined}
          >
            {["All payments", "Failed & disputed", "Reconciliation"][i]}
          </Link>
        ))}
      </nav>
      <form
        action="/admin/payments"
        key={query}
        className="grid grid-cols-1 min-[440px]:grid-cols-2 items-end gap-3 text-xs sm:grid-cols-3 xl:grid-cols-6 [&_input]:mt-1 [&_input]:h-11 [&_input]:w-full [&_input]:rounded [&_input]:border [&_input]:px-2 [&_input]:text-sm"
      >
        <input type="hidden" name="view" value={f.view} />
        <input type="hidden" name="days" value={f.days} />
        <label>
          Intent or full order ID
          <input name="q" type="search" defaultValue={f.q} maxLength={128} />
        </label>
        <label>
          Status
          <select
            name="status"
            className="mt-1 h-11 w-full rounded border bg-background px-2 text-sm"
            defaultValue={f.status}
          >
            <option value="">Any status</option>
            {payments
              .filter((s) => s !== "unpaid")
              .map((s) => (
                <option key={s} value={s}>
                  {title(s)}
                </option>
              ))}
          </select>
        </label>
        <label>
          Method
          <input
            name="method"
            defaultValue={f.method}
            placeholder="card"
            pattern="[a-z0-9_]+"
            maxLength={50}
          />
        </label>
        <label>
          From
          <input name="from" defaultValue={f.from} type="date" />
        </label>
        <label>
          Through
          <input name="to" defaultValue={f.to} type="date" />
        </label>
        <div className="flex flex-wrap gap-3">
          <Button>Apply</Button>
          <Button variant="link" size="link" asChild>
            <Link prefetch={false} href={url + "view=" + f.view}>
              Clear
            </Link>
          </Button>
        </div>
      </form>
      {f.view === "reconcile" && (
        <p>
          Compare recorded payments with the last Stripe check. Resync refreshes
          fees, method and disputes and replays recent Stripe events. Unchecked
          payments need a first sync.
        </p>
      )}
      <p className="text-muted-foreground">
        {total} payments · {f.from || "Last " + f.days + " days"}
        {f.to && " through " + f.to}
      </p>
      {rows.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-left [&_td]:px-3 [&_td]:py-5 [&_th]:p-3 [&_th]:font-medium">
            <thead className="text-xs text-muted-foreground">
              <tr>
                {[
                  "Order & PaymentIntent",
                  "Amount",
                  "Fee",
                  "Method",
                  "Database",
                  ...(f.view === "reconcile" ? ["Stripe", "Comparison"] : []),
                  "Actions",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => (
                <tr key={p.id} className="border-y hover:bg-muted/40">
                  <td>
                    <Link
                      className="font-medium text-accent underline"
                      prefetch={false}
                      href={"/admin/orders/" + p.order_id}
                    >
                      #{p.order_id.slice(0, 8)}
                    </Link>
                    <p className="select-all whitespace-nowrap text-xs">
                      {p.stripe_payment_intent}
                    </p>
                    <small className="whitespace-nowrap text-muted-foreground">
                      {stamp(p.created_at)}
                    </small>
                  </td>
                  <td>
                    {money(p.amount, p.currency)}
                    {p.refunded > 0 && (
                      <small className="block">
                        {money(p.refunded, p.currency)} refunded
                      </small>
                    )}
                  </td>
                  <td>
                    {p.fee !== null && p.fee_currency
                      ? money(p.fee, p.fee_currency)
                      : "—"}
                  </td>
                  <td>{p.method ?? "—"}</td>
                  <td>
                    <Badge value={p.status} />
                    {p.dispute && (
                      <p className="mt-2">Dispute · {title(p.dispute)}</p>
                    )}
                  </td>
                  {f.view === "reconcile" && (
                    <>
                      <td>
                        {p.stripe_status ? title(p.stripe_status) : "—"}
                        {p.stripe_amount !== null && p.stripe_currency && (
                          <small className="block">
                            {money(p.stripe_amount, p.stripe_currency)} ·{" "}
                            {money(p.stripe_refunded ?? 0, p.stripe_currency)}{" "}
                            refunded
                          </small>
                        )}
                      </td>
                      <td>
                        <Badge value={comparePayment(p)} />
                        {p.checked_at && (
                          <small className="block">{stamp(p.checked_at)}</small>
                        )}
                      </td>
                    </>
                  )}
                  <td>
                    {f.view === "reconcile" ? (
                      <Resync id={p.id} />
                    ) : (
                      <RefundButton payment={p} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="border-y py-10 text-center">
          No payments in this view. Try another period or clear the filters.
        </p>
      )}
      <Pager
        page={f.page}
        pages={Math.ceil(total / paymentPageSize)}
        href={(page) => url + paymentParams({ ...f, page })}
      />
    </>
  );
}
