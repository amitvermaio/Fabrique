"use client";
import { useEffect } from "react";
import { useShopping } from "@/store/shopping";
import { useDiscovery } from "@/store/discovery";
import { useCatalog } from "@/hooks/useCatalog";
import { suggestions } from "@/lib/discovery";
import { ProductShelf } from "./ProductShelf";
export function RecentProducts({ id }: { id?: string }) {
  const { consent, recent, visit } = useDiscovery();
  const saved = useShopping((s) => s.saved);
  useEffect(() => {
    if (id && consent === "yes") visit(id);
  }, [id, consent, visit]);
  const { products, error, retry } = useCatalog(
    consent === "yes" &&
      (recent.some((x) => x !== id) || (!id && !!saved.length)),
  );
  if (consent !== "yes") return null;
  if (error)
    return (
      <p className="p-gutter" role="alert">
        Personalised picks unavailable.{" "}
        <button className="underline" onClick={retry}>
          Retry
        </button>
      </p>
    );
  if (!products) return null;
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
