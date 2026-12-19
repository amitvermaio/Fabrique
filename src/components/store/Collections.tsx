"use client";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { useShopping } from "@/store/shopping";
import type { HomeData } from "@/server/queries/home";

const campaigns = ["coastal", "everyday", "weekend"];
export function Collections({ groups }: { groups: HomeData["collections"] }) {
  const open = useShopping((s) => s.open);
  return (
    <section id="collections" className="px-gutter pt-section">
      <div className="mb-7 flex flex-wrap items-center justify-between gap-2">
        <h2 className="editorial">Featured collections</h2>
        <button
          className="flex min-h-11 items-center gap-2 text-sm underline-offset-4 hover:underline"
          onClick={() => open("catalog")}
        >
          Shop all <ArrowUpRight size={17} />
        </button>
      </div>
      <div className="grid gap-5 sm:grid-cols-3">
        {campaigns.map((slug, index) => {
          const group = groups.find((g) => g.slug === slug);
          return (
            group && (
              <button
                key={slug}
                className="group relative isolate aspect-[4/5] overflow-hidden bg-ink text-left text-white"
                onClick={() => open("catalog", slug)}
              >
                <div className="absolute inset-0 -z-10 scale-[1.01] motion-safe:transition-transform motion-safe:duration-700 motion-safe:group-hover:scale-105">
                  <Image
                    src="/collections.png"
                    alt=""
                    fill
                    sizes="(max-width:640px) 180vw, 100vw"
                    className="object-cover"
                    style={{ objectPosition: index * 50 + "% center" }}
                  />
                </div>
                <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-1 bg-linear-to-t from-black/70 to-transparent p-5 pt-20 lg:p-8 lg:pt-28">
                  <span className="font-display text-3xl tracking-tight lg:text-[clamp(2rem,3vw,4rem)]">
                    {group.name}
                  </span>
                  <ArrowUpRight className="mb-1 shrink-0" />
                </div>
              </button>
            )
          );
        })}
      </div>
    </section>
  );
}
