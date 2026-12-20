import { RefundButton } from "@/components/admin/PaymentControls";
import { ownerOrder } from "@/server/queries/owner";
import { money } from "@/lib/catalog";
import { canInvoice, destination } from "@/lib/order";
import { stamp, title } from "@/lib/admin";
import { trackingLink } from "@/schemas/account";
import { Panel, Badge } from "@/components/admin/Report";
import { EditOrder, Operations } from "@/components/admin/Operations";
import { Button } from "@/components/ui/button";
export default async function Order({
  params,
}: PageProps<"/admin/orders/[id]">) {
  const o = await ownerOrder((await params).id);
  const amount = (n: number) => money(n, o.currency);
  const print = "/admin/orders/" + o.id + "/print?doc=";
  const link = trackingLink.safeParse(o.tracking_url);
  const address = o.shipping_address;
  const phone =
    typeof address === "object" &&
    !Array.isArray(address) &&
    typeof address.phone === "string"
      ? address.phone
      : null;
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="mb-2 font-display text-4xl sm:text-5xl">
            Order #{o.id.slice(0, 8)}
          </h1>
          <p className="text-muted-foreground">{stamp(o.created_at)}</p>
          <p className="mt-1 text-xs wrap-anywhere">{o.id}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {canInvoice(o) && (
            <Button asChild variant="outline">
              <a href={print + "invoice"} target="_blank" rel="noopener">
                Print invoice
              </a>
            </Button>
          )}
          <Button asChild variant="outline">
            <a href={print + "packing"} target="_blank" rel="noopener">
              Print packing slip
            </a>
          </Button>
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-4 border-y py-4">
        <Badge value={o.status} />
        <Operations key={o.status} ids={[o.id]} statuses={[o.status]} />
      </div>
      {o.status === "cancelled" &&
        o.payments.some((p) =>
          ["succeeded", "partially_refunded"].includes(p.status),
        ) && (
          <p role="status" className="bg-muted p-4">
            This cancelled order has a captured payment. Review the payment
            below for a refund.
          </p>
        )}
      <div className="grid gap-6 wrap-anywhere xl:grid-cols-[1.6fr_1fr]">
        <div className="min-w-0 space-y-6">
          <Panel heading="Items">
            <ul className="divide-y">
              {o.order_items.map((i) => (
                <li key={i.id} className="flex justify-between gap-4 py-3">
                  <div>
                    <strong>{i.product_name}</strong>
                    <p className="text-muted-foreground">
                      {i.color} · {i.size} · {i.sku}
                    </p>
                    {i.quantity} × {amount(i.price)}
                  </div>
                  <span>{amount(i.price * i.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-2 border-t pt-4 tabular-nums">
              {Object.entries({
                Subtotal: o.subtotal,
                ["Discount " + (o.coupons?.code ?? "")]: -o.discount,
                Delivery: o.shipping,
                ...(o.included_tax !== null
                  ? { "Included tax": o.included_tax }
                  : { "Additional tax": o.tax }),
                Total: o.total,
              }).map(([label, value]) => (
                <div
                  key={label}
                  className="flex justify-between last:text-lg last:font-medium"
                >
                  <dt>{label}</dt>
                  <dd>{value === null ? "Unavailable" : amount(value)}</dd>
                </div>
              ))}
            </dl>
          </Panel>
          <Panel heading="Payment">
            {!o.payments.length && <p>No payment recorded yet.</p>}
            {o.payments.map((p) => (
              <div key={p.id} className="space-y-2">
                <div className="flex justify-between">
                  <Badge value={p.status} />
                  {amount(p.amount)}
                </div>
                <p>
                  {stamp(p.created_at)} · {p.stripe_payment_intent ?? p.id}
                </p>
                {o.transactions
                  .filter((t) => t.id === p.id)
                  .map((t) => (
                    <RefundButton key={t.id} payment={t} />
                  ))}
                {p.refunds.map((r, i) => (
                  <p key={i}>
                    Refund · {title(r.status)} · {amount(r.amount)}
                  </p>
                ))}
              </div>
            ))}
          </Panel>
          <Panel heading="Internal notes">
            <EditOrder id={o.id} />
            {o.order_notes
              .sort((a, b) => b.created_at.localeCompare(a.created_at))
              .map((n) => (
                <article key={n.id} className="border-t pt-4">
                  <p className="whitespace-pre-wrap">{n.body}</p>
                  <small className="text-muted-foreground">
                    {stamp(n.created_at)} · Staff{" "}
                    {n.author_id?.slice(0, 8) ?? "unknown"}
                  </small>
                </article>
              ))}
          </Panel>
        </div>
        <div className="min-w-0 space-y-6">
          <Panel heading="Customer">
            <p>
              {o.profiles?.full_name ||
                (o.user_id ? "Registered customer" : "Guest checkout")}
              <br />
              <a href={"mailto:" + o.email} className="underline">
                {o.email}
              </a>
            </p>
            <div>
              <h3 className="font-medium">
                Ship to · {o.shipping_methods?.name}
              </h3>
              <address className="not-italic">
                {destination(address)}
                <br />
                {phone}
              </address>
            </div>
            <p className="text-muted-foreground">
              No separate billing address on file.
            </p>
          </Panel>
          <Panel heading="Tracking">
            {o.tracking_number &&
              (link.success ? (
                <a
                  href={link.data}
                  target="_blank"
                  rel="noreferrer"
                  className="underline"
                >
                  {o.tracking_number} ↗
                </a>
              ) : (
                <p>{o.tracking_number}</p>
              ))}
            {["paid", "processing", "shipped"].includes(o.status) ? (
              <>
                <p className="text-muted-foreground">
                  Save tracking before marking shipped. Shipment email uses the
                  saved details.
                </p>
                <EditOrder
                  id={o.id}
                  tracking={o.tracking_number}
                  url={o.tracking_url}
                />
              </>
            ) : (
              !o.tracking_number && <p>No tracking assigned.</p>
            )}
          </Panel>
          <Panel heading="Status timeline">
            <ol className="ml-1 border-l">
              {o.order_status_history
                .sort((a, b) => b.created_at.localeCompare(a.created_at))
                .map((h) => (
                  <li className="relative pb-5 pl-5 last:pb-0" key={h.id}>
                    <span className="absolute top-1 -left-1.5 size-3 rounded-full bg-accent" />
                    {title(h.status)}
                    <p className="text-xs text-muted-foreground">
                      {stamp(h.created_at)}
                    </p>
                  </li>
                ))}
            </ol>
            {!o.order_status_history.length && <p>No recorded changes.</p>}
          </Panel>
        </div>
      </div>
    </>
  );
}
