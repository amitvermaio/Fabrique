import { pairings } from "@/server/queries/discovery";
import { money } from "@/lib/catalog";
import { existsSync } from "node:fs";
import { join } from "node:path";
import Link from "next/link";
import { Suspense } from "react";
import type { Product } from "@/lib/catalog";
import { productBySlug, deliveryDisplay } from "@/server/queries/product";
import { community } from "@/server/queries/community";
import { getHome } from "@/server/queries/home";
import { Community } from "@/components/store/Community";
import { BuyBox } from "@/components/store/BuyBox";
import { Gallery } from "@/components/store/Gallery";
import { RecentProducts } from "@/components/store/RecentProducts";
import { ProductShelf } from "@/components/store/ProductShelf";
type Props = PageProps<"/product/[slug]">;
function links(p: Product) {
  const base = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return {
    url: new URL("/product/" + p.slug, base).href,
    image: p.demoPhoto
      ? new URL("/api/product-image/" + p.slug, base).href
      : (p.image ?? undefined),
  };
}
export async function generateMetadata({ params }: Props) {
  const p = await productBySlug((await params).slug);
  const { url, image } = links(p);
  const title = p.seoTitle || p.name + " — Fabrique";
  return {
    title,
    description: p.seoDescription || p.description,
    alternates: { canonical: url },
    openGraph: {
      title,
      url,
      description: p.seoDescription || p.description,
      images: image ? [image] : [],
    },
  };
}
async function Feedback({ id }: { id: string }) {
  const data = await community(id).catch(() => null);
  return data ? (
    <Community data={data} id={id} />
  ) : (
    <p id="reviews" className="px-gutter py-8">
      Reviews and questions are temporarily unavailable. Reload to retry.
    </p>
  );
}
export default async function Page({ params }: Props) {
  const p = await productBySlug((await params).slug);
  const methods = await deliveryDisplay().catch(() => []);
  const method = methods.find((m) => m.code === "standard") ?? methods[0];
  const { url, image } = links(p);
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    image,
    url,
    description: p.seoDescription || p.description,
    brand: { "@type": "Brand", name: p.brand },
    aggregateRating: p.rating
      ? {
          "@type": "AggregateRating",
          ratingValue: p.rating.toFixed(2),
          reviewCount: p.reviewCount,
        }
      : undefined,
    offers: p.variants.map((v) => ({
      "@type": "Offer",
      url,
      priceCurrency: v.currency,
      price: (v.price / 100).toFixed(2),
      availability:
        "https://schema.org/" + (v.stock ? "InStock" : "OutOfStock"),
      name: v.color + " · " + v.size,
    })),
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(schema).replace(/</g, "\\u003c"),
        }}
      />
      <div className="mx-auto w-full max-w-[1480px] px-gutter pb-section">
        <nav
          className="flex gap-3 py-6 text-sm text-muted-foreground"
          aria-label="Breadcrumb"
        >
          <Link prefetch={false} href="/shop">
            Shop
          </Link>
          {p.category && (
            <>
              {" "}
              /{" "}
              <Link prefetch={false} href={"/category/" + p.category.slug}>
                {p.category.name}
              </Link>
            </>
          )}
        </nav>
        <div className="grid items-start gap-8 md:grid-cols-[1.15fr_1fr] lg:gap-20">
          <div className="md:sticky md:top-20">
            <Gallery
              key={p.id}
              product={p}
              model={
                !!p.model ||
                existsSync(
                  join(process.cwd(), "public", "models", p.slug + ".glb"),
                )
              }
            />
          </div>
          <div className="min-w-0 lg:py-6">
            <p className="text-sm font-medium text-muted-foreground">
              {p.brand}
            </p>
            <h1 className="editorial mt-2 mb-4 lg:text-6xl">{p.name}</h1>
            <a
              href="#reviews"
              className="mb-6 inline-block text-sm underline underline-offset-4"
            >
              {p.rating
                ? "★ " +
                  p.rating.toFixed(1) +
                  " · " +
                  p.reviewCount +
                  (p.reviewCount === 1 ? " review" : " reviews")
                : "Be the first to review"}
            </a>
            {method?.code === "standard" && method.free_from !== null && (
              <p className="mb-5 rounded bg-muted p-3 text-sm">
                Free standard delivery on{" "}
                {money(method.free_from, method.currency)} or more after
                discounts.
              </p>
            )}
            <BuyBox
              key={p.id}
              product={p}
              days={method ? [method.min_days, method.max_days] : undefined}
            />
            {Object.entries({
              Highlights: p.description,
              Details: [
                p.brand,
                p.category?.name,
                [...new Set(p.variants.map((v) => v.color))].join(", "),
                [...new Set(p.variants.map((v) => v.size))].join(", "),
              ]
                .filter(Boolean)
                .join(" · "),
              Care:
                p.category?.slug === "accessories"
                  ? "Store dry, away from direct sunlight. Follow the care instructions supplied with the piece."
                  : "Check the care label before washing or ironing. Separate light and dark colours and dry away from direct sunlight.",
            }).map(([title, body]) => (
              <details key={title} className="border-b py-5">
                <summary className="cursor-pointer">{title}</summary>
                <p className="mt-4 leading-7 text-muted-foreground">{body}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
      <Suspense
        fallback={
          <p
            role="status"
            className="px-gutter py-section text-muted-foreground"
          >
            Loading reviews and questions…
          </p>
        }
      >
        <Feedback id={p.id} />
      </Suspense>
      <Suspense fallback={null}>
        <Suggestions p={p} />
      </Suspense>{" "}
      <RecentProducts key={p.id} id={p.id} />
    </>
  );
}

async function Suggestions({ p }: { p: Product }) {
  const [{ products }, { frequent, also }] = await Promise.all([
    getHome(),
    pairings(p.id).catch(() => ({ frequent: [], also: [] })),
  ]);
  const related = products
    .filter((x) => ![...frequent, ...also].some((y) => y.id === x.id))
    .filter((x) => x.id !== p.id && x.category?.slug === p.category?.slug)
    .slice(0, 8);
  return (
    <>
      {" "}
      {frequent.length > 0 && (
        <ProductShelf
          id="together"
          title="Frequently bought together"
          products={frequent}
        />
      )}
      {also.length > 0 && (
        <ProductShelf
          id="also-bought"
          title="Customers also bought"
          products={also}
        />
      )}
      {related.length > 0 && (
        <ProductShelf
          id="related"
          products={related}
          title="You may also like"
        />
      )}
    </>
  );
}
