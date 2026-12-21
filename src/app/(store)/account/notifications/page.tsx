import Link from "next/link";
import { notifications, profile } from "@/server/queries/account";
import { AccountForm } from "@/components/account/AccountForm";
export default async function Page() {
  const [p, { alerts, subscriptions }] = await Promise.all([
    profile(),
    notifications(),
  ]);
  return (
    <>
      <h2>Email preferences</h2>
      <p className="text-sm text-muted-foreground">
        Order confirmations are sent separately. These settings control optional
        updates to {p.email}.
      </p>
      <AccountForm action="preferences" label="Save preferences">
        {(
          [
            ["delivery_alerts", "Shipping and delivery"],
            ["return_alerts", "Return and refund progress"],
            ["stock_alerts", "Back-in-stock alerts"],
            ["cart_alerts", "Remind me about items left in my cart by email"],
          ] as const
        ).map(([key, label]) => (
          <label className="flex items-center gap-3" key={key}>
            <input
              className="size-4 accent-foreground"
              name={key}
              type="checkbox"
              defaultChecked={p[key]}
            />
            {label}
          </label>
        ))}
      </AccountForm>
      <h2 className="mt-10">Stock alerts</h2>
      {!subscriptions.length && (
        <p>Select a sold-out size on a product page to get notified.</p>
      )}
      {subscriptions.map((s) => {
        const v = s.product_variants;
        return (
          <div
            key={s.id}
            className="flex flex-wrap items-center justify-between gap-2 border-t py-3 text-sm"
          >
            <div>
              {v?.products ? (
                <Link
                  className="underline"
                  href={"/product/" + v.products.slug}
                >
                  {v.products.name} · {v.color} · {v.size}
                </Link>
              ) : (
                "Product unavailable"
              )}
              <p>
                {v?.stock
                  ? "Available now"
                  : s.available_at
                    ? "Alert complete"
                    : "Waiting for stock"}
              </p>
            </div>
            <AccountForm
              action="unsubscribe"
              id={s.id}
              label="Remove alert"
              small
            />
          </div>
        );
      })}
      <h2 className="mt-10">Recent updates</h2>
      {!alerts.length && <p>There are no updates yet.</p>}
      {alerts.map((a) => (
        <p key={a.id} className="border-t py-4 text-sm">
          <time className="mr-4 text-muted-foreground">
            {a.created_at.slice(0, 10)}
          </time>
          {a.order_id ? (
            <Link className="underline" href={"/account/orders/" + a.order_id}>
              {a.message}
            </Link>
          ) : (
            a.message
          )}
        </p>
      ))}
    </>
  );
}
