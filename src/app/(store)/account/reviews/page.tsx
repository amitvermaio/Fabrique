import Link from "next/link";
import { reviews } from "@/server/queries/account";
export default async function Page() {
  const rows = await reviews();
  return (
    <>
      <h2>My reviews</h2>
      {!rows.length && (
        <p>
          You haven’t reviewed a piece yet.{" "}
          <Link className="underline" href="/account/orders">
            Find an order
          </Link>
        </p>
      )}
      {rows.map((r) => (
        <article key={r.id} className="space-y-3 border-t py-6">
          <h3>
            {r.products ? (
              <Link
                href={"/product/" + r.products.slug + "#reviews"}
                className="underline"
              >
                {r.products.name}
              </Link>
            ) : (
              "Unavailable product"
            )}
          </h3>
          <p className="text-sm">
            {"★".repeat(r.rating) + "☆".repeat(5 - r.rating)} ·{" "}
            {r.approved ? "Published" : "Awaiting review"}
            {r.verified_purchase && " · Verified purchase"} ·{" "}
            {r.created_at.slice(0, 10)}
          </p>
          <p>{r.body}</p>
        </article>
      ))}
    </>
  );
}
