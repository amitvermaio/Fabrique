import Link from "next/link";
import { dashboard } from "@/server/queries/owner";
import { rollup } from "@/lib/admin";
import { money } from "@/lib/catalog";
import { Panel } from "@/components/admin/Report";
import { Trend } from "@/components/admin/Trend";
export default async function Overview({ searchParams }: PageProps<"/admin">) {
  const { days, stats } = await dashboard((await searchParams).days);
  const { orders, revenue, average, conversion } = rollup(stats);
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="page-title">Store overview</h1>
        <nav
          aria-label="Reporting period"
          className="flex rounded-md bg-muted p-1"
        >
          {[7, 30, 90].map((n) => (
            <Link
              prefetch={false}
              key={n}
              href={"/admin?days=" + n}
              aria-current={n === days ? "page" : undefined}
              className="rounded px-4 py-3 hover:underline underline-offset-4 aria-[current]:bg-background aria-[current]:shadow-sm"
            >
              {n} days
            </Link>
          ))}
        </nav>
      </div>
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-5">
        {[
          ["Net revenue", money(revenue, "INR")],
          ["Orders", orders],
          ["Average order value", money(average, "INR")],
          ["New customers", stats.customers],
          ["Checkout conversion", conversion],
        ].map(([label, value], i) => (
          <div
            key={label}
            className={
              "flex flex-col justify-between rounded-md p-4 sm:p-5 " +
              (i
                ? "bg-muted"
                : "col-span-2 bg-accent text-accent-foreground xl:col-span-1")
            }
          >
            <dt>{label}</dt>
            <dd className="mt-2 text-xl sm:text-2xl tracking-tight tabular-nums wrap-anywhere">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <Panel heading="Sales over time">
        {orders ? (
          <Trend key={days} daily={stats.daily} />
        ) : (
          <p>
            No INR orders in this period. Daily sales will appear here after
            checkout begins.
          </p>
        )}
        <p className="border-t pt-4 text-xs text-muted-foreground">
          Order dates in IST · Revenue after successful refunds · Average per
          captured order · {stats.converted} of {stats.attempts} checkouts
          converted
        </p>
      </Panel>
      <div className="grid gap-6 md:grid-cols-2">
        <Panel heading="Top products">
          {stats.top.length ? (
            <ol className="divide-y">
              {stats.top.map((p, i) => (
                <li className="flex items-center gap-3 py-3" key={p.name}>
                  <span className="text-muted-foreground">0{i + 1}</span>
                  <span className="grow">
                    {p.name}
                    <small className="block text-muted-foreground">
                      {p.units} sold
                    </small>
                  </span>
                  {money(p.gross, "INR")} gross
                </li>
              ))}
            </ol>
          ) : (
            <p>No paid sales to rank yet.</p>
          )}
        </Panel>
        <Panel heading={"Low stock · " + stats.lowCount}>
          {!stats.lowCount ? (
            <p>All published variants are above their alert thresholds.</p>
          ) : (
            <ul className="divide-y">
              {stats.low.map((v) => (
                <li
                  className="flex items-center justify-between gap-3 py-3"
                  key={v.sku}
                >
                  <div>
                    {v.name}
                    <small className="block text-muted-foreground">
                      {v.sku} · Alert at {v.threshold}
                    </small>
                  </div>
                  <strong className="whitespace-nowrap text-accent">
                    {v.stock} left
                  </strong>
                </li>
              ))}
            </ul>
          )}
          {stats.lowCount > 8 && <p>Showing the eight lowest stock levels.</p>}
        </Panel>
      </div>
    </>
  );
}
