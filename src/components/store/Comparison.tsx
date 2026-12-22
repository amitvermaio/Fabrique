"use client";
import Link from "next/link";
import { money, type Product } from "@/lib/catalog";
import { useDiscovery } from "@/store/discovery";
import { ProductPhoto } from "./CatalogImage";
export function Comparison({ products }: { products: Product[] }) {
  const { compared, toggle, loaded } = useDiscovery();
  const items = compared.flatMap(
    (id) => products.find((p) => p.id === id) ?? [],
  );
  return (
    <section className="mx-auto w-full max-w-7xl space-y-6 px-gutter py-section">
      <h1 className="editorial">Compare pieces</h1>
      <p>
        Choose up to four pieces.{" "}
        <Link className="underline" href="/shop">
          Browse the shop
        </Link>
      </p>
      {!loaded ? (
        <p role="status">Loading selection…</p>
      ) : !items.length ? (
        <p>No pieces selected. Use Compare on any product card.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm [&_td]:p-3 [&_th]:p-3 [&_tr]:border-b">
            <thead>
              <tr>
                <th scope="col">Details</th>
                {items.map((p) => (
                  <th className="min-w-44 align-top" key={p.id}>
                    <Link
                      href={"/product/" + p.slug}
                      className="block text-accent underline"
                    >
                      <span className="relative mb-3 block aspect-[4/5] w-36 bg-muted">
                        <ProductPhoto product={p} />
                      </span>
                      {p.name}
                    </Link>
                    <button
                      onClick={() => toggle(p.id)}
                      aria-label={"Remove " + p.name}
                      className="min-h-11 font-normal underline"
                    >
                      Remove
                    </button>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {Object.entries({
                From: (p: Product) =>
                  money(
                    Math.min(...p.variants.map((v) => v.price)),
                    p.variants[0].currency,
                  ),
                Brand: (p: Product) => p.brand,
                Rating: (p: Product) =>
                  p.rating
                    ? p.rating.toFixed(1) + " / 5 · " + p.reviewCount
                    : "No reviews",
                Colours: (p: Product) =>
                  [...new Set(p.variants.map((v) => v.color))].join(", "),
                "Available sizes": (p: Product) =>
                  [
                    ...new Set(
                      p.variants.filter((v) => v.stock).map((v) => v.size),
                    ),
                  ].join(", ") || "Sold out",
                Description: (p: Product) => p.description,
              }).map(([label, value]) => (
                <tr key={label}>
                  <th scope="row">{label}</th>
                  {items.map((p) => (
                    <td key={p.id} className="align-top">
                      {value(p)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {compared.some((id) => !items.some((p) => p.id === id)) && (
        <button
          className="underline"
          onClick={() =>
            compared
              .filter((id) => !items.some((p) => p.id === id))
              .forEach(toggle)
          }
        >
          Clear unavailable pieces
        </button>
      )}
    </section>
  );
}
