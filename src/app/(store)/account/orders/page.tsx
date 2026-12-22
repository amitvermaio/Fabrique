import { OrderThumbnail } from "@/components/store/OrderThumbnail";
import Link from "next/link";
import { money } from "@/lib/catalog";
import { orders } from "@/server/queries/account";
export default async function Page() {
  const list = await orders();
  return (
    <>
      <h2>Orders</h2>
      {!list.length && (
        <p>
          No orders yet.{" "}
          <Link className="underline" href="/shop">
            Explore the collection
          </Link>
        </p>
      )}
      {list.map((o) => (
        <Link
          key={o.id}
          href={"/account/orders/" + o.id}
          className="block space-y-4 border-t py-6 hover:bg-muted"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
            <span>
              #{o.id.slice(0, 8).toUpperCase()} · {o.created_at.slice(0, 10)}
            </span>
            <span className="bg-muted px-3 py-2 capitalize">
              {o.status.replaceAll("_", " ")}
            </span>
          </div>
          <ul className="space-y-3">
            {o.order_items.map((i) => (
              <li key={i.variant_id} className="flex items-center gap-3">
                <OrderThumbnail item={i} />
                <span>
                  {i.product_name} × {i.quantity}
                </span>
              </li>
            ))}
          </ul>
          <div className="flex justify-between text-sm">
            <strong>{o.total !== null && money(o.total, o.currency)}</strong>
            <span className="underline">View order</span>
          </div>
        </Link>
      ))}
    </>
  );
}
