import Link from "next/link";
import { customerDetails } from "@/server/queries/management";
import { Badge, Pager } from "@/components/admin/Report";
import { ManageForm } from "@/components/admin/ManageForm";
import { money } from "@/lib/catalog";
import { stamp } from "@/lib/admin";
export default async function Customer({
  params,
  searchParams,
}: PageProps<"/admin/customers/[id]">) {
  const { customer: c, orders } = await customerDetails(
    (await params).id,
    await searchParams,
  );
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-2 wrap-anywhere">
          <h1 className="font-display text-5xl">{c.full_name || "Customer"}</h1>
          <p>{c.email}</p>
          <p>Joined {stamp(c.created_at)}</p>
        </div>
        <ManageForm
          fields={{ op: "block", id: c.id, blocked: !c.blocked }}
          label={c.blocked ? "Unblock account" : "Block account"}
          warning={
            c.blocked
              ? "Restore access to this account?"
              : "Block account access and signed-in orders?"
          }
        />
      </div>
      <div className="rounded-lg bg-muted p-6">
        <p>Lifetime value after refunds</p>
        <p className="mt-2 text-3xl tabular-nums">{money(c.lifetime, "INR")}</p>
      </div>
      <h2 className="font-display text-3xl">Orders · {orders.total}</h2>
      {!orders.total && <p>No orders yet.</p>}
      {orders.rows.map((o) => (
        <Link
          className="flex flex-wrap items-center justify-between gap-4 border-t py-4"
          prefetch={false}
          href={"/admin/orders/" + o.id}
          key={o.id}
        >
          <span className="text-accent underline">#{o.id.slice(0, 8)}</span>
          {stamp(o.created_at)}
          <Badge value={o.status} />
          {money(o.total ?? 0, o.currency)}
        </Link>
      ))}
      <Pager
        page={orders.page}
        pages={orders.pages}
        href={(n) => "/admin/customers/" + c.id + "?page=" + n}
      />
    </>
  );
}
