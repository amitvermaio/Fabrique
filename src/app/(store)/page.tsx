import { CookiePreferences } from "@/components/store/CookiePreferences";
import { JsonLd } from "@/components/store/JsonLd";
import { absolute, pageMeta } from "@/lib/seo";
import { storeInfo } from "@/server/queries/storeInfo";
import { deliveryDisplay } from "@/server/queries/product";
import { RecentProducts } from "@/components/store/RecentProducts";
import { Suspense } from "react";
import { Hero } from "@/components/store/Hero";
import { Collections } from "@/components/store/Collections";
import { ProductShelf } from "@/components/store/ProductShelf";
import { Story, Testimonials, Journal } from "@/components/store/Story";
import { Newsletter } from "@/components/store/Newsletter";
import { Reveal } from "@/components/shared/Reveal";
import { getHome } from "@/server/queries/home";
import { money } from "@/lib/catalog";
import Loading from "./loading";

export const metadata = pageMeta(
  "/",
  "The Coastal Edit",
  "Discover Fabrique’s seasonal clothing, accessories and collections.",
);
async function Catalog() {
  const [info, rates] = await Promise.all([storeInfo(), deliveryDisplay()]);
  const rate = rates.find((r) => r.code === "standard");
  const { products, collections, testimonials, offer, ranking } =
    await getHome();
  const ranked = ranking.ids.flatMap((id) =>
    products.filter((p) => p.id === id),
  );
  return (
    <>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "OnlineStore",
          name: info.name,
          url: absolute("/"),
          email: info.support_email || undefined,
        }}
      />
      {rate?.free_from != null && (
        <p className="border-y px-gutter py-4 text-center text-sm">
          Free standard delivery on orders of{" "}
          {money(rate.free_from, rate.currency)} or more after discounts
        </p>
      )}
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
          <RecentProducts />
          {offer?.percent_off && (
            <aside className="flex flex-wrap items-center justify-center gap-x-10 gap-y-3 bg-ink px-gutter py-10 text-center text-white">
              <p className="font-display text-4xl">
                {offer.percent_off}% off orders from{" "}
                {money(offer.minimum, offer.currency)}, up to{" "}
                {money(offer.max_discount, offer.currency)}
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
      <Newsletter code={offer?.code} />
    </>
  );
}

export default function Home() {
  return (
    <>
      <Hero />
      <CookiePreferences />
      <Suspense fallback={<Loading />}>
        <Catalog />
      </Suspense>
    </>
  );
}
