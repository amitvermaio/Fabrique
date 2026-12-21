"use client";
import { useEffect, useState } from "react";
import type { Product } from "@/lib/catalog";

let pending: Promise<Product[]> | undefined;
function load() {
  pending ??= fetch("/api/catalog", { signal: AbortSignal.timeout(10000) })
    .then(async (response) => {
      if (!response.ok) throw Error("Catalog unavailable");
      return (await response.json()) as Product[];
    })
    .finally(() => {
      pending = undefined;
    });
  return pending;
}
export function useCatalog(enabled: boolean) {
  const [products, set] = useState<Product[]>();
  const [error, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    load()
      .then((rows) => {
        if (active) {
          set(rows);
          fail(false);
        }
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [enabled, attempt]);
  return {
    products,
    error,
    retry: () => {
      fail(false);
      retry((x) => x + 1);
    },
  };
}
