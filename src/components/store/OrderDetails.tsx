import { OrderThumbnail } from "@/components/store/OrderThumbnail";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ownedOrder } from "@/server/queries/orders";
import { money } from "@/lib/catalog";
import { OrderStatus } from "./OrderStatus";
export async function OrderDetails({
  id,
  returned = false,
}: {
  id: unknown;
  returned?: boolean;
}) {
  const order = await ownedOrder(id);
  if (!order) notFound();
  if (order.total === null) throw Error("Missing order total");
  const pending = order.status === "pending";
  const cancelled = order.status === "cancelled";
  const failed = pending && order.payments.some((p) => p.status === "failed");
  const amount = (v: number) => money(v, order.currency);
  const heading = cancelled
    ? "Checkout cancelled"
    : failed
      ? "Payment unsuccessful"
      : pending
        ? "Awaiting payment confirmation"
        : order.status === "refunded"
          ? "Order refunded"
          : "Thank you for your order";
  return (
    <section className="mx-auto w-full max-w-2xl space-y-6 px-gutter py-section">
      <p className="text-sm font-medium text-muted-foreground">
        Order {order.id.slice(0, 8)} · Test mode
      </p>
      <h1 className="editorial">{heading}</h1>
      <p>
        {pending
          ? failed
            ? "You can retry payment until the reservation expires."
            : returned
              ? "We’re waiting for Stripe. Please do not pay again."
              : "Your items are reserved until " +
                new Date(order.checkout_attempts!.expires_at).toLocaleString(
                  "en-IN",
                  { timeZone: "Asia/Kolkata" },
                ) +
                " IST."
          : cancelled
            ? "Your reservation has been released."
            : "Status · " +
              order.status.replaceAll("_", " ") +
              (order.payments.some((p) => p.status === "partially_refunded")
                ? " · Partially refunded"
                : "")}
      </p>
      <OrderStatus
        id={order.id}
        pending={pending}
        controls={!returned || failed}
      />
      <ul className="divide-y border-y">
        {order.order_items.map((i, index) => (
          <li key={index} className="flex justify-between gap-4 py-5">
            <OrderThumbnail item={i} />
            <div className="min-w-0 flex-1">
              {i.product_name}
              <p className="text-sm text-muted-foreground">
                {i.size} · {i.color} · Qty {i.quantity}
              </p>
            </div>
            {amount(i.quantity * i.price)}
          </li>
        ))}
      </ul>
      <dl className="space-y-3">
        {Object.entries({
          Subtotal: order.subtotal,
          Discount: order.discount ? -order.discount : 0,
          Delivery: order.shipping,
          ...(order.included_tax !== null
            ? { "Included tax": order.included_tax }
            : { "Additional tax": order.tax }),
          Total: order.total,
        }).map(([label, v]) => (
          <div
            className="flex justify-between last:border-t last:pt-3 last:font-medium"
            key={label}
          >
            <dt>{label}</dt>
            <dd>{amount(v)}</dd>
          </div>
        ))}
      </dl>
      <div className="flex gap-6 underline">
        {returned && <Link href={"/order/" + order.id}>View order</Link>}
        <Link href={cancelled ? "/cart" : "/shop"}>
          {cancelled ? "Return to cart" : "Continue shopping"}
        </Link>
      </div>
    </section>
  );
}
