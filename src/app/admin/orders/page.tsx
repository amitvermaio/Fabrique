import Link from "next/link";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Pager } from "@/components/admin/Report";
import { OrderTable } from "@/components/admin/OrderTable";
import {
  filters,
  params,
  payments,
  statuses,
  sortOptions,
} from "@/schemas/admin";
import { title } from "@/lib/admin";
import { orderPage, pageSize } from "@/server/queries/owner";
export default async function Orders({
  searchParams,
}: PageProps<"/admin/orders">) {
  const f = filters.parse(await searchParams);
  const { rows, total } = await orderPage(f);
  const query = params(f);
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="page-title">
          Orders <span className="text-3xl text-muted-foreground">{total}</span>
        </h1>
        <Button asChild variant="outline">
          <a href={"/admin/orders/export?" + query} download>
            <Download />
            Export filtered CSV
          </a>
        </Button>
      </div>
      <form
        key={query}
        action="/admin/orders"
        className="grid grid-cols-1 min-[440px]:grid-cols-2 gap-3 rounded-lg bg-muted p-4 text-xs sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 [&_input]:mt-1 [&_input]:h-11 [&_input]:w-full [&_input]:border [&_input]:rounded [&_input]:bg-background [&_input]:px-3 [&_input]:text-sm [&_select]:mt-1 [&_select]:h-11 [&_select]:w-full [&_select]:border [&_select]:rounded [&_select]:bg-background [&_select]:px-2 [&_select]:text-sm"
      >
        <label className="min-[440px]:col-span-2">
          Search orders
          <input
            name="q"
            type="search"
            maxLength={120}
            placeholder="Order, customer, item or tracking"
            defaultValue={f.q}
          />
        </label>
        {(["status", "payment"] as const).map((k) => (
          <label key={k}>
            {k === "status" ? "Order status" : "Payment"}
            <select name={k} defaultValue={f[k]}>
              <option value="">All</option>
              {(k === "status" ? statuses : payments).map((v) => (
                <option key={v} value={v}>
                  {title(v)}
                </option>
              ))}
            </select>
          </label>
        ))}
        <label>
          Sort by
          <select name="sort" defaultValue={f.sort}>
            {Object.entries(sortOptions).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        {(["from", "to"] as const).map((k) => (
          <label key={k}>
            {title(k)} (IST)
            <input name={k} type="date" defaultValue={f[k]} />
          </label>
        ))}
        {(["min", "max"] as const).map((k) => (
          <label key={k}>
            {title(k)} total (₹)
            <input
              name={k}
              type="number"
              min={0}
              max="9999999.99"
              step=".01"
              defaultValue={f[k]}
            />
          </label>
        ))}
        <div className="flex flex-wrap items-end gap-3">
          <Button>Apply</Button>
          <Button asChild variant="link" size="link">
            <Link prefetch={false} href="/admin/orders">
              Clear
            </Link>
          </Button>
        </div>
      </form>
      {rows.length ? (
        <OrderTable
          rows={rows}
          key={query + rows.map((r) => r.id + r.status).join()}
        />
      ) : (
        <p className="border-y py-12 text-center">
          No orders found. Try clearing the filters or selecting another date
          range.
        </p>
      )}
      <Pager
        page={f.page}
        pages={Math.ceil(total / pageSize)}
        href={(page) => "/admin/orders?" + params({ ...f, page })}
      />
    </>
  );
}
