import { Suspense } from "react";
import { Hero } from "@/components/store/Hero";
import { ShopPanel } from "@/components/store/ShopPanel";
import { Collections } from "@/components/store/Collections";
import { ProductShelf } from "@/components/store/ProductShelf";
import { Story, Testimonials, Journal } from "@/components/store/Story";
import { Newsletter } from "@/components/store/Newsletter";
import { Reveal } from "@/components/shared/Reveal";
import { getHome } from "@/server/queries/home";
import { money } from "@/lib/catalog";
import Loading from "./loading";

async function Catalog() {
  const { products, collections, testimonials, offer, ranking } =
    await getHome();
  const ranked = ranking.ids.flatMap((id) =>
    products.filter((p) => p.id === id),
  );
  return (
    <>
      <ShopPanel
        products={products}
        groups={Object.fromEntries(collections.map((c) => [c.slug, c.name]))}
      />
      {products.length ? (
        <>
          <Reveal>
            <Collections groups={collections} />
          </Reveal>
          <Reveal>
            <ProductShelf
              id="arrivals"
              title="New arrivals"
              products={products.slice(0, 12)}
            />
          </Reveal>
          {offer?.percent_off && (
            <aside className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 bg-ink px-gutter py-10 text-center text-white">
              <p className="font-display text-4xl">
                {offer.percent_off}% off orders from{" "}
                {money(offer.minimum, offer.currency)}
              </p>
              <span className="text-sm">
                Use code{" "}
                <strong className="ml-2 tracking-widest">{offer.code}</strong>
              </span>
            </aside>
          )}
          <Reveal>
            <ProductShelf
              id="bestsellers"
              title="Bestsellers"
              products={ranked.slice(0, 12)}
              note={
                ranking.bySales
                  ? undefined
                  : "Early favourites, ranked by customer reviews."
              }
            />
          </Reveal>
        </>
      ) : (
        <p className="p-section text-center">
          The collection is currently empty.
        </p>
      )}
      <Reveal>
        <Story />
      </Reveal>
      <Reveal>
        <Testimonials reviews={testimonials} />
      </Reveal>
      <Reveal>
        <Journal />
      </Reveal>
      <Newsletter />
    </>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <Suspense fallback={<Loading />}>
        <Catalog />
      </Suspense>
    </>
  );
}
