"use client";
import { useEffect } from "react";
import { useShopping } from "@/store/shopping";
import { useDiscovery } from "@/store/discovery";
import type { Product } from "@/lib/catalog";
import { suggestions } from "@/lib/discovery";
import { ProductShelf } from "./ProductShelf";
export function RecentProducts({
  products,
  id,
}: {
  products: Product[];
  id?: string;
}) {
  const { consent, recent, visit } = useDiscovery();
  const saved = useShopping((s) => s.saved);
  useEffect(() => {
    if (id && consent === "yes") visit(id);
  }, [id, consent, visit]);
  const history = recent
    .filter((x) => x !== id)
    .flatMap((x) => products.find((p) => p.id === x) ?? []);
  const picks =
    !id && consent === "yes" ? suggestions(products, recent, saved) : [];
  return (
    <>
      {picks.length > 0 && (
        <ProductShelf
          id="recommended"
          title="Recommended for you"
          products={picks}
          note="Inspired by your wishlist and recent views."
        />
      )}
      {history.length > 0 && (
        <ProductShelf id="recent" title="Recently viewed" products={history} />
      )}
    </>
  );
}
