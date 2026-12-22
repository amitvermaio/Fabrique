import { Suspense } from "react";
import { permit, slowDown } from "@/server/rateLimit";
import { JsonLd } from "./JsonLd";
import { absolute } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { filtersSchema, slugSchema, type Params } from "@/schemas/catalog";
import { getHome } from "@/server/queries/home";
import {
  categoryTrail,
  departments,
  garmentType,
} from "@/server/queries/departments";
import { matches } from "@/server/queries/matches";
import { listing, listingHref, matchVariants, pageSize } from "@/lib/listing";
import { ProductCard } from "./ProductCard";
import { ProductPhoto } from "./CatalogImage";
import { ListingControls, TileRail } from "./ListingControls";
import { RememberSearch } from "./Suggestions";
import s from "./Listing.module.css";

type Kind =
  | "shop"
  | "search"
  | "category"
  | "collections"
  | "new-arrivals"
  | "bestsellers"
  | "sale";
type Props = {
  kind: Kind;
  searchParams: Promise<Params>;
  params?: Promise<{ slug: string }>;
};

export function Listing(props: Props) {
  return (
    <Suspense
      fallback={
        <section
          role="status"
          className="px-gutter py-10 motion-safe:animate-pulse"
        >
          <span className="sr-only">Loading products</span>
          <div className="mb-8 h-12 w-2/5 bg-muted" />
          <div className="mb-10 flex gap-4 overflow-hidden">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="h-32 w-24 shrink-0 bg-muted" />
            ))}
          </div>
          <div className={s.grid}>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="aspect-[4/5] bg-muted" />
            ))}
          </div>
        </section>
      }
    >
      <Results {...props} />
    </Suspense>
  );
}

async function Results({ kind, params, searchParams }: Props) {
  const slug = (await params)?.slug;
  if (slug && !slugSchema.safeParse(slug).success) notFound();
  const f = filtersSchema.parse(await searchParams);
  const [{ products, collections, ranking }, categories] = await Promise.all([
    getHome(),
    kind === "category" ? departments() : [],
  ]);
  const trail = categoryTrail(categories, slug);
  const group =
    kind === "category"
      ? trail.at(-1)
      : collections.find((c) => c.slug === slug);
  if (slug && !group) notFound();
  const path = "/" + kind + (slug ? "/" + slug : "");
  const title =
    group?.name ??
    (kind === "search"
      ? f.q
        ? "Results for “" + f.q + "”"
        : "Search"
      : kind === "new-arrivals"
        ? "New arrivals"
        : kind === "bestsellers"
          ? "Bestsellers"
          : kind === "sale"
            ? "Sale"
            : "Shop all");
  const heading =
    kind === "category" &&
    trail.length === 1 &&
    !categories.some((c) => c.parent_id === trail[0].id) &&
    ["men", "women", "kids"].includes(slug ?? "")
      ? title + (slug === "kids" ? "’ clothing" : "’s clothing")
      : title;
  let items = products.flatMap((p) => {
    const lineage = categoryTrail(categories, p.category?.slug);
    if (kind === "category" && !lineage.some((c) => c.slug === slug)) return [];
    if (kind === "collections" && !p.collections.includes(slug!)) return [];
    const variants =
      kind === "sale"
        ? p.variants.filter(
            (v) => v.compare_at_price && v.compare_at_price > v.price,
          )
        : p.variants;
    if (!variants.length) return [];
    return [
      {
        ...p,
        variants,
        type: lineage[trail.length]?.name ?? garmentType(p.name),
      },
    ];
  });
  if (kind === "bestsellers") {
    const byId = new Map(items.map((p) => [p.id, p]));
    items = ranking.ids.flatMap((id) => byId.get(id) ?? []);
  }
  if (kind === "new-arrivals") items = items.slice(0, 24);
  if (f.q) {
    if (!(await permit("search")))
      return (
        <section className="p-gutter">
          <h1 className="editorial">Search paused</h1>
          <p role="alert">{slowDown}</p>
          <Link href="/shop" className="underline">
            Browse the shop
          </Link>
        </section>
      );
    const lookup = new Map(items.map((p) => [p.id, p]));
    items = (await matches(f.q)).flatMap(
      (hit) => lookup.get(hit.product_id) ?? [],
    );
  } else if (kind === "search") items = [];
  const results = listing(items, f);
  const clear = listingHref(path, filtersSchema.parse({ q: f.q }));
  const allTypes = { ...f, type: [], page: 1 };
  const groups = new Map<
    string,
    { sample: (typeof items)[number]; count: number }
  >();
  for (const item of items) {
    const entry = groups.get(item.type) ?? { sample: item, count: 0 };
    if (matchVariants(item, allTypes).length) entry.count++;
    groups.set(item.type, entry);
  }
  const tabs = [...groups]
    .map(([name, { count }]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const rows = items.map(({ type, brand, rating, variants }) => ({
    type,
    brand,
    rating,
    variants: variants.map(
      ({ size, color, price, compare_at_price, stock }) => ({
        size,
        color,
        price,
        compare_at_price,
        stock: stock > 0 ? 1 : 0,
      }),
    ),
  }));
  const shown = Math.min(results.page * pageSize, results.total);
  const crumbs = [
    { name: "Home", href: "/" },
    ...trail.map((c) => ({ name: c.name, href: "/category/" + c.slug })),
  ];
  if (kind !== "category" || heading !== title)
    crumbs.push({
      name: kind === "category" ? "Clothing" : title,
      href: clear,
    });
  if (f.type.length === 1 && groups.has(f.type[0]))
    crumbs.push({ name: f.type[0], href: listingHref(path, f) });
  return (
    <div className="min-w-0 px-gutter pb-section">
      {kind !== "search" && (
        <JsonLd
          value={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: heading,
            itemListElement: results.items.map((p, i) => ({
              "@type": "ListItem",
              position: (results.page - 1) * pageSize + i + 1,
              url: absolute("/product/" + p.slug),
              name: p.name,
            })),
          }}
        />
      )}
      <header className="border-t pt-5 pb-6">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap gap-2 text-xs text-muted-foreground"
        >
          {crumbs.map((c, i) => (
            <span key={i} className="min-w-0 wrap-anywhere">
              {i > 0 && (
                <span aria-hidden="true" className="mr-2 opacity-60">
                  /
                </span>
              )}
              {i === crumbs.length - 1 ? (
                <span aria-current="page">{c.name}</span>
              ) : (
                <Link
                  prefetch={false}
                  href={c.href}
                  className="hover:underline"
                >
                  {c.name}
                </Link>
              )}
            </span>
          ))}
        </nav>
        <div className="mt-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 font-display">
          <h1 className="editorial">{heading}</h1>
          <span className="text-xl text-muted-foreground sm:text-2xl">
            · {results.total} {results.total === 1 ? "product" : "products"}
          </span>
        </div>
        {kind === "bestsellers" && !ranking.bySales && (
          <p className="mt-2 text-sm text-muted-foreground">
            Early favourites, ranked by customer reviews.
          </p>
        )}
        {kind === "search" && (
          <>
            <RememberSearch query={f.q} />
            <form
              action="/search"
              className="mt-4 flex max-w-md border-b border-foreground"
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
        )}
      </header>
      {tabs.length > 0 && (
        <TileRail>
          {tabs.map(({ name }) => (
            <Link
              key={name}
              aria-label={name}
              scroll={false}
              prefetch={false}
              aria-current={f.type.includes(name) ? "page" : undefined}
              href={listingHref(path, {
                ...allTypes,
                type: f.type.length === 1 && f.type[0] === name ? [] : [name],
              })}
            >
              <span className="relative block aspect-[4/5]">
                <ProductPhoto product={groups.get(name)!.sample} />
              </span>
              <span>{name}</span>
            </Link>
          ))}
        </TileRail>
      )}
      <ListingControls
        heading={heading}
        path={path}
        filters={f}
        tabs={tabs}
        rows={rows}
        total={results.total}
        clear={clear}
      >
        {results.total ? (
          <>
            <div className={s.grid}>
              <h2 className="sr-only">Products</h2>
              {results.items.map((p, i) => (
                <ProductCard key={p.id} product={p} lead={i === 0} />
              ))}
            </div>
            <div className="mx-auto mt-12 w-fit text-center text-sm">
              <p>
                Showing{" "}
                {results.page > 1
                  ? (results.page - 1) * pageSize + 1 + "–"
                  : ""}
                {shown} of {results.total}
              </p>
              <progress
                className={s.progress}
                aria-label="Catalog progress"
                value={shown}
                max={results.total}
              />
            </div>
            {results.pages > 1 && (
              <nav
                aria-label="Pagination"
                className="mt-5 flex flex-wrap justify-center gap-2"
              >
                {Array.from({ length: results.pages }, (_, i) => (
                  <Link
                    prefetch={false}
                    key={i}
                    href={listingHref(path, { ...f, page: i + 1 })}
                    aria-current={results.page === i + 1 ? "page" : undefined}
                    className="grid size-11 place-items-center rounded-full border border-transparent hover:border-foreground aria-current:bg-foreground aria-current:text-background"
                  >
                    {i + 1}
                  </Link>
                ))}
              </nav>
            )}
          </>
        ) : (
          <section className="py-14 text-center">
            <h2 className="font-display text-4xl">
              {kind === "search" && !f.q
                ? "What are you looking for?"
                : "No matching pieces"}
            </h2>
            <p className="mt-3 text-muted-foreground">
              Try another size, remove a filter or search by fabric.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-5 underline underline-offset-4">
              {["Linen", "Denim", "Cotton"].map((q) => (
                <Link prefetch={false} key={q} href={"/search?q=" + q}>
                  {q}
                </Link>
              ))}
              <Link href="/shop">Shop all</Link>
            </div>
          </section>
        )}
      </ListingControls>
    </div>
  );
}
