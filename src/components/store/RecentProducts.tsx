"use client";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/catalog";
import { ProductShelf } from "./ProductShelf";
export function RecentProducts({
  products,
  id,
}: {
  products: Product[];
  id: string;
}) {
  const [history, set] = useState<string[]>([]);
  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      try {
        const key = "fabrique-recent-products";
        const previous: unknown = JSON.parse(localStorage.getItem(key) || "[]");
        const ids = Array.isArray(previous)
          ? previous
              .filter((x) => typeof x === "string" && x !== id)
              .slice(0, 8)
          : [];
        set(ids);
        localStorage.setItem(key, JSON.stringify([id, ...ids]));
      } catch {
        /* Browsing also works without storage. */
      }
    });
    return () => cancelAnimationFrame(frame);
  }, [id]);
  const recent = history.flatMap((x) => products.find((p) => p.id === x) ?? []);
  return recent.length ? (
    <ProductShelf id="recent" title="Recently viewed" products={recent} />
  ) : null;
}
