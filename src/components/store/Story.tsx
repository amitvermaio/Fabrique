import Image from "next/image";
import { Star } from "lucide-react";
import type { HomeData } from "@/server/queries/home";

const scenes = [
  "Sunlit folds of silk",
  "A linen shirt overlooking the sea",
  "Leather bag on limestone steps",
  "Sunglasses on a café terrace",
  "Denim and striped cotton",
  "Ivory dress on a coastal walk",
];
function Scene({ index }: { index: number }) {
  return (
    <div className="relative aspect-square overflow-hidden bg-muted">
      <div
        className="absolute h-[200%] w-[300%] scale-[1.015]"
        style={{
          left: -(index % 3) * 100 + "%",
          top: index > 2 ? "-100%" : "0%",
          transformOrigin:
            (index % 3) * 50 + "% " + (index > 2 ? 100 : 0) + "%",
        }}
      >
        <Image
          src="/journal.png"
          alt={scenes[index]}
          sizes="(max-width: 640px) 100vw, 75vw"
          fill
          className="object-cover"
        />
      </div>
    </div>
  );
}
export function Story() {
  return (
    <section
      id="story"
      className="grid items-center bg-[#eae4d9] text-ink md:grid-cols-2"
    >
      <Scene index={0} />
      <div className="px-gutter py-section">
        <p className="eyebrow">Our story</p>
        <h2 className="editorial my-6">It starts with the fabric.</h2>
        <p className="max-w-md leading-8">
          The weight of a trench collar. The way linen softens after a summer of
          wear. At Fabrique, we choose the cloth first, then cut each piece to
          bring out what makes it feel good to wear.
        </p>
        <a
          href="#collections"
          className="mt-7 inline-flex min-h-11 items-center text-sm underline underline-offset-8"
        >
          Explore the collections
        </a>
      </div>
    </section>
  );
}
export function Testimonials({
  reviews,
}: {
  reviews: HomeData["testimonials"];
}) {
  if (!reviews.length) return null;
  return (
    <section className="px-gutter py-section text-center">
      <h2 className="editorial mb-10">In their words</h2>
      <div className="grid gap-10 md:grid-cols-3">
        {reviews.slice(0, 3).map((r) => (
          <figure key={r.product} className="flex flex-col items-center">
            <div
              className="flex gap-1"
              role="img"
              aria-label={r.rating + " out of 5 stars"}
            >
              {Array.from({ length: r.rating }, (_, i) => (
                <Star key={i} size={14} fill="currentColor" />
              ))}
            </div>
            <blockquote className="my-5 max-w-sm font-display text-2xl leading-snug">
              “{r.text}”
            </blockquote>
            <figcaption className="mt-auto text-sm text-muted-foreground">
              {r.name} · {r.product}
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
export function Journal() {
  return (
    <section aria-label="Fabrique gallery">
      <h2 className="eyebrow mb-5 text-center">Fabrique in focus</h2>
      <div className="grid grid-cols-3 gap-1 sm:grid-cols-6">
        {scenes.map((scene, i) => (
          <Scene key={scene} index={i} />
        ))}
      </div>
    </section>
  );
}
