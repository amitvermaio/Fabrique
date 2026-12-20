import Link from "next/link";
import { Registry } from "@/components/admin/Registry";
import { returnQueue } from "@/server/queries/management";
import { ManageForm } from "@/components/admin/ManageForm";
import { RefundButton } from "@/components/admin/PaymentControls";
import { Badge } from "@/components/admin/Report";
import { stamp, title } from "@/lib/admin";
import { money } from "@/lib/catalog";
export default async function Returns({
  searchParams,
}: PageProps<"/admin/returns">) {
  const data = await returnQueue(await searchParams);
  return (
    <Registry
      heading="Returns"
      path="returns"
      page={data}
      options={["requested", "approved", "rejected", "received", "refunded"]}
    >
      {data.rows.map((r) => {
        const item = r.order_items,
          limit = item.price * r.quantity;
        const payments = data.payments.filter(
          (p) => p.order_id === item.order_id,
        );
        return (
          <article
            key={r.id}
            className="flex flex-wrap items-center justify-between gap-6 py-6"
          >
            <div className="min-w-0 max-w-xl space-y-2 wrap-anywhere">
              <p>
                {title(r.request_kind)} · {stamp(r.created_at)}{" "}
                <Badge value={r.status} />
              </p>
              <Link
                prefetch={false}
                href={"/admin/orders/" + item.order_id}
                className="text-accent underline"
              >
                #{item.order_id.slice(0, 8)}
              </Link>{" "}
              · {item.orders.email}
              <p>
                <strong>
                  {r.quantity} × {item.product_name}
                </strong>{" "}
                · {item.sku} · {money(limit, item.currency)} before discounts
              </p>
              <p>{r.reason}</p>
              {r.photo_paths.map((_, i) => (
                <a
                  key={i}
                  className="mr-4 underline"
                  href={"/api/returns/" + r.id + "/" + i}
                  target="_blank"
                  rel="noopener"
                >
                  Photo {i + 1}
                </a>
              ))}
            </div>
            <div className="flex max-w-sm flex-wrap gap-3">
              {(r.status === "requested"
                ? ["approved", "rejected"]
                : r.status === "approved"
                  ? ["received"]
                  : []
              ).map((status) => (
                <ManageForm
                  key={status}
                  label={
                    status === "approved"
                      ? "Approve"
                      : status === "rejected"
                        ? "Reject"
                        : "Mark received"
                  }
                  fields={{ op: "return", id: r.id, status }}
                  warning={"Set this request to " + status + "?"}
                />
              ))}
              {["approved", "received"].includes(r.status) && (
                <>
                  {payments.map((p) => (
                    <RefundButton
                      key={p.id}
                      payment={p}
                      returnId={r.id}
                      limit={limit}
                    />
                  ))}
                  <p className="text-xs text-muted-foreground">
                    Check discounts and prior credits before confirming. A
                    successful refund closes this request.
                  </p>
                </>
              )}
            </div>
          </article>
        );
      })}
    </Registry>
  );
}
