"use client";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import type { Product } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./ProductCard";

export function ProductShelf({
  id,
  title,
  products,
  note,
}: {
  id: string;
  title: string;
  products: Product[];
  note?: string;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setNear(true);
          observer.disconnect();
        }
      },
      { rootMargin: "400px" },
    );
    observer.observe(track.current!);
    return () => observer.disconnect();
  }, []);
  function move(direction: number) {
    const row = track.current!;
    const distance =
      (row.firstElementChild?.clientWidth ?? 0) +
      parseFloat(getComputedStyle(row).columnGap);
    const end = row.scrollWidth - row.clientWidth;
    const target = row.scrollLeft + direction * distance;
    row.scrollTo({
      left: target < -1 ? end : target > end + 1 ? 0 : target,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  return (
    <section id={id} className="px-gutter py-section" aria-label={title}>
      <div className="mb-7 flex items-center justify-between gap-2">
        <div>
          <h2 className="editorial">{title}</h2>
          {note && <p className="mt-2 text-sm text-muted-foreground">{note}</p>}
        </div>
        {products.length > 1 && (
          <div className="flex shrink-0 gap-1">
            <Button
              size="icon"
              variant="ghost"
              className="rounded-full border"
              aria-label={"Previous " + title}
              onClick={() => move(-1)}
            >
              <ArrowLeft />
            </Button>
            <Button
              size="icon"
              variant="ghost"
              className="rounded-full border"
              aria-label={"Next " + title}
              onClick={() => move(1)}
            >
              <ArrowRight />
            </Button>
          </div>
        )}
      </div>
      <div
        ref={track}
        className="-m-2 grid snap-x snap-mandatory auto-cols-[calc(50%_-_0.5rem)] grid-flow-col gap-4 overflow-x-auto p-2 [scrollbar-width:none] lg:auto-cols-[calc(25%_-_1.125rem)] lg:gap-6 [&>article]:snap-start"
      >
        {(near ? products : products.slice(0, 4)).map((p) => (
          <ProductCard key={p.id} product={p} />
        ))}
        {!products.length && (
          <p className="col-span-2 text-muted-foreground">
            No pieces available here.{" "}
            <Link className="underline underline-offset-4" href="/shop">
              Shop all pieces
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}
