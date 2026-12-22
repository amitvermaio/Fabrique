import { OrderThumbnail } from "@/components/store/OrderThumbnail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { customerOrder } from "@/server/queries/account";
import { trackingLink } from "@/schemas/account";
import { Reorder, ReturnForm } from "@/components/account/OrderActions";
import { Button } from "@/components/ui/button";
import { money } from "@/lib/catalog";
import { canInvoice, dateText, destination } from "@/lib/order";
export default async function OrderPage({
  params,
}: PageProps<"/account/orders/[id]">) {
  const order = await customerOrder((await params).id);
  if (!order || order.total === null) notFound();
  const tracking = trackingLink.safeParse(order.tracking_url);
  const format = (n: number) => money(n, order.currency);
  const history = order.order_status_history.sort(
    (a, b) => Date.parse(a.created_at) - Date.parse(b.created_at),
  );
  const eligible = order.order_items
    .filter((i) => !i.returns.some((r) => r.status !== "rejected"))
    .map(({ id, size, color, quantity, product_name }) => ({
      id,
      size,
      color,
      quantity,
      product_name,
    }));
  const refunded = order.refunded;
  return (
    <>
      <Link
        href="/account/orders"
        className="mb-6 inline-block text-sm underline"
      >
        ← All orders
      </Link>
      <h2>Order #{order.id.slice(0, 8).toUpperCase()}</h2>
      <div className="flex flex-wrap gap-3">
        {order.status === "pending" ? (
          <Button asChild>
            <Link href={"/order/" + order.id}>Manage payment</Link>
          </Button>
        ) : (
          <Reorder
            quantities={Object.fromEntries(
              order.order_items.map((i) => [i.variant_id, i.quantity]),
            )}
          />
        )}
        {canInvoice(order) && (
          <Button asChild variant="outline">
            <a href={"/account/orders/" + order.id + "/invoice"} download>
              Download invoice PDF
            </a>
          </Button>
        )}
      </div>
      <div className="my-8 grid gap-6 bg-muted/60 p-5 sm:grid-cols-2 sm:p-7">
        <div>
          <h3 className="mb-4 font-display text-3xl">Order timeline</h3>
          <ol className="ml-1 border-l">
            {history.map((h) => (
              <li
                className="relative pb-4 pl-5 text-sm last:pb-0 before:absolute before:top-1.5 before:-left-1 before:size-2 before:rounded-full before:bg-foreground"
                key={h.id}
              >
                <p className="capitalize">{h.status.replaceAll("_", " ")}</p>
                <time className="text-muted-foreground" dateTime={h.created_at}>
                  {dateText(h.created_at)} ·{" "}
                  {new Date(h.created_at).toLocaleTimeString("en-IN", {
                    timeZone: "Asia/Kolkata",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}{" "}
                  IST
                </time>
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-3 text-sm">
          <h3 className="font-display text-3xl">Delivery</h3>
          <p>{destination(order.shipping_address)}</p>
          {order.tracking_number && (
            <p>Tracking number · {order.tracking_number}</p>
          )}
          {tracking.success ? (
            <a
              className="inline-block underline"
              href={tracking.data}
              rel="noopener noreferrer"
              target="_blank"
            >
              Track parcel ↗
            </a>
          ) : (
            !order.tracking_number && <p>Tracking details are unavailable.</p>
          )}
        </div>
      </div>
      <ul className="divide-y border-b">
        {order.order_items.map((i) => (
          <li key={i.id} className="py-4">
            <div className="flex items-center gap-3">
              <OrderThumbnail item={i} />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-5">
                  <strong>{i.product_name}</strong>
                  {format(i.quantity * i.price)}
                </div>
                <p className="text-sm">
                  {i.size} · {i.color} · Qty {i.quantity}
                </p>
              </div>
            </div>
            {i.returns.map((r) => (
              <div className="mt-3 border-l pl-4 text-sm" key={r.id}>
                <p className="capitalize">
                  {r.request_kind} · {r.status} · Qty {r.quantity}
                </p>
                <p>{r.reason}</p>
                {r.photo_paths.map((_, index) => (
                  <a
                    className="mr-4 underline"
                    key={index}
                    target="_blank"
                    rel="noopener noreferrer"
                    href={"/api/returns/" + r.id + "/" + index}
                  >
                    Photo {index + 1}
                  </a>
                ))}
              </div>
            ))}
          </li>
        ))}
      </ul>
      <dl className="ml-auto mt-6 max-w-sm space-y-3 text-sm">
        {Object.entries({
          Subtotal: order.subtotal,
          Discount: -order.discount,
          Shipping: order.shipping,
          ...(order.included_tax !== null
            ? { "Included tax": order.included_tax }
            : { "Additional tax": order.tax }),
          ...(refunded ? { Refunded: refunded } : {}),
          "Order total": order.total,
        }).map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between last:text-lg last:font-medium"
          >
            <dt>{label}</dt>
            <dd>{format(value || 0)}</dd>
          </div>
        ))}
      </dl>
      {order.status === "delivered" && (
        <ReturnForm order={order.id} lines={eligible} />
      )}
    </>
  );
}
