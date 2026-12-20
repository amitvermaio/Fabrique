import { priceCart } from "@/server/pricing";
import Link from "next/link";
import { z } from "zod";
import { money } from "@/lib/catalog";
import { checkoutItem, shippingMethods } from "@/server/queries/product";
export const metadata = { title: "Order review", robots: { index: false } };
export default async function Checkout({
  searchParams,
}: PageProps<"/checkout">) {
  const id = z.uuid().safeParse((await searchParams).variant);
  const item = id.success ? await checkoutItem(id.data) : null;
  const method =
    item &&
    (await shippingMethods()).find(
      (m) => m.currency === item.currency && m.code === "standard",
    );
  const quote =
    item?.stock && method
      ? priceCart([{ ...item, quantity: 1 }], method)
      : null;
  return (
    <section className="mx-auto w-full max-w-xl space-y-6 px-6 py-section">
      <h1 className="editorial">Order review</h1>
      {!item?.stock ? (
        <p>
          This selection is unavailable.{" "}
          <Link className="underline" href="/shop">
            Return to shop
          </Link>
        </p>
      ) : (
        <>
          <Link href={"/product/" + item.products.slug} className="underline">
            {item.products.name}
          </Link>
          <p>
            {item.color} · {item.size} · Qty 1
          </p>
          <div className="flex justify-between">
            Item <span>{money(item.price, item.currency)}</span>
          </div>
          {method && quote ? (
            <>
              <div className="flex justify-between">
                {method.name}
                <span>{money(quote.shipping, item.currency)}</span>
              </div>
              <strong className="flex justify-between border-t pt-5">
                Estimated total <span>{money(quote.total, item.currency)}</span>
              </strong>
            </>
          ) : (
            <p>Shipping unavailable</p>
          )}
          <p className="bg-muted p-5">
            Payments are unavailable in this preview. No order has been placed.
          </p>
        </>
      )}
    </section>
  );
}
