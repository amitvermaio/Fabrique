import { permit, slowDown } from "@/server/rateLimit";
import { JsonLd } from "./JsonLd";
import { absolute } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { X } from "lucide-react";
import { filtersSchema, slugSchema, type Params } from "@/schemas/catalog";
import { getHome } from "@/server/queries/home";
import { matches } from "@/server/queries/matches";
import { listing, listingHref } from "@/lib/listing";
import { sizeOrder } from "@/lib/catalog";
import { ProductCard } from "./ProductCard";
import { ListingControls, Sort } from "./ListingControls";
import { RememberSearch } from "./Suggestions";

export async function Listing({
  kind,
  slug,
  params,
}: {
  kind: "shop" | "search" | "category" | "collections";
  slug?: string;
  params: Params;
}) {
  const f = filtersSchema.parse(params);
  const { products, collections } = await getHome();
  const categories = [
    ...new Map(
      products.flatMap((p) =>
        p.category ? [[p.category.slug, p.category] as const] : [],
      ),
    ).values(),
  ];
  const group = (kind === "category" ? categories : collections).find(
    (g) => g.slug === slug,
  );
  if (slug !== undefined && (!slugSchema.safeParse(slug).success || !group))
    notFound();
  const path = "/" + kind + (slug ? "/" + slug : "");
  const heading =
    group?.name ??
    (kind === "search"
      ? f.q
        ? "Results for “" + f.q + "”"
        : "Search"
      : "Shop all");
  let items = products.filter((p) =>
    kind === "category"
      ? p.category?.slug === slug
      : kind === "collections"
        ? p.collections.includes(slug!)
        : true,
  );
  if (f.q) {
    if (!(await permit("search")))
      return (
        <section className="p-gutter">
          <h1 className="editorial">Search paused</h1>
          <p role="alert">{slowDown}</p>
          <Link prefetch={false} href="/shop" className="underline">
            Browse the shop
          </Link>
        </section>
      );
    const lookup = new Map(items.map((p) => [p.id, p]));
    items = (await matches(f.q)).flatMap(
      (hit) => lookup.get(hit.product_id) ?? [],
    );
  } else if (kind === "search") items = [];
  const unique = (values: string[]) => [...new Set(values)].sort();
  const options = {
    size: unique(items.flatMap((p) => p.variants.map((v) => v.size))).sort(
      (a, b) => sizeOrder.indexOf(a) - sizeOrder.indexOf(b),
    ),
    color: unique(items.flatMap((p) => p.variants.map((v) => v.color))),
    brand: unique(items.flatMap((p) => (p.brand ? [p.brand] : []))),
  };
  const results = listing(items, f);
  const clear = listingHref(path, filtersSchema.parse({ q: f.q }));
  const controls = (
    <ListingControls
      key={listingHref(path, f)}
      path={path}
      filters={f}
      options={options}
    />
  );
  const chips = (
    ["size", "color", "brand", "min", "max", "rating", "stock"] as const
  ).flatMap((key) => {
    const current = f[key];
    return (Array.isArray(current) ? current : current ? [current] : []).map(
      (value) => (
        <Link
          prefetch={false}
          className="inline-flex items-center gap-2 rounded-full bg-muted hover:underline underline-offset-4 px-4 py-2 text-sm"
          key={key + value}
          href={listingHref(path, {
            ...f,
            page: 1,
            [key]: Array.isArray(current)
              ? current.filter((v) => v !== value)
              : undefined,
          })}
        >
          {key === "stock"
            ? "In stock"
            : key === "rating"
              ? value + "★ & up"
              : key === "min" || key === "max"
                ? key + " ₹" + value
                : value}
          <X size={14} />
        </Link>
      ),
    );
  });
  return (
    <div className="px-gutter pb-section">
      {kind !== "search" && (
        <JsonLd
          value={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: heading,
            itemListElement: results.items.map((p, i) => ({
              "@type": "ListItem",
              position: i + 1,
              url: absolute("/product/" + p.slug),
              name: p.name,
            })),
          }}
        />
      )}
      <header className="border-t py-9 text-center">
        <h1 className="editorial break-words">{heading}</h1>
        {kind === "search" ? (
          <>
            <RememberSearch query={f.q} />
            <form
              action="/search"
              className="mx-auto mt-6 flex max-w-md border-b border-foreground"
            >
              <input
                className="h-12 min-w-0 flex-1"
                type="search"
                name="q"
                aria-label="Search products"
                required
                minLength={2}
                maxLength={100}
                defaultValue={f.q}
                placeholder="Search Fabrique"
              />
              <button>Search</button>
            </form>
          </>
        ) : (
          <nav
            aria-label="Browse catalog"
            className="mt-5 flex flex-wrap justify-center gap-3 text-sm sm:gap-6"
          >
            {[
              { name: "All", slug: "" },
              ...(kind === "collections" ? collections : categories),
            ].map((g) => (
              <Link
                prefetch={false}
                key={g.slug}
                href={
                  g.slug
                    ? "/" +
                      (kind === "collections" ? "collections" : "category") +
                      "/" +
                      g.slug
                    : "/shop"
                }
                className="py-2 underline-offset-8 hover:underline aria-current:underline"
                aria-current={
                  path === (g.slug ? "/" + kind + "/" + g.slug : "/shop")
                    ? "page"
                    : undefined
                }
              >
                {g.name}
              </Link>
            ))}
          </nav>
        )}
      </header>
      <div className="grid gap-x-10 lg:grid-cols-[14rem_1fr]">
        <div className="col-span-full flex items-center justify-between border-y py-2 text-sm">
          <span className="hidden font-medium lg:inline">Filters</span>
          <div className="lg:hidden">{controls}</div>
          <span className="text-muted-foreground">{results.total} pieces</span>
          <Sort filters={f} path={path} />
        </div>
        <div className="hidden pt-4 lg:block">{controls}</div>
        <div className="min-w-0 pt-6">
          {chips.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2">
              {chips}
              <Link
                prefetch={false}
                className="p-2 text-sm underline"
                href={clear}
              >
                Clear all
              </Link>
            </div>
          )}
          {results.total ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-9 xl:grid-cols-3">
              <h2 className="sr-only">Products</h2>
              {results.items.map((p, i) => (
                <ProductCard lead={i === 0} key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <section className="py-12 text-center">
              <h2 className="font-display text-4xl">
                {kind === "search" && !f.q
                  ? "What are you looking for?"
                  : "No matching pieces"}
              </h2>
              <p className="mt-3 text-muted-foreground">
                Try a different size or search for a fabric.
              </p>
              <div className="mt-6 flex flex-wrap justify-center gap-5 underline underline-offset-4">
                {["Linen", "Denim", "Cotton"].map((q) => (
                  <Link prefetch={false} key={q} href={"/search?q=" + q}>
                    {q}
                  </Link>
                ))}
                <Link prefetch={false} href="/shop">
                  Shop all
                </Link>
              </div>
            </section>
          )}
          {results.pages > 1 && (
            <nav
              aria-label="Pagination"
              className="mt-12 flex flex-wrap justify-center gap-2"
            >
              {Array.from({ length: results.pages }, (_, i) => (
                <Link
                  prefetch={false}
                  key={i}
                  href={listingHref(path, { ...f, page: i + 1 })}
                  aria-current={results.page === i + 1 ? "page" : undefined}
                  className="grid size-11 place-items-center border border-input hover:border-foreground aria-current:bg-foreground aria-current:text-background"
                >
                  {i + 1}
                </Link>
              ))}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}
