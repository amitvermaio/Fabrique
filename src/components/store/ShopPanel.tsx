"use client";
import { Suggestions } from "./Suggestions";
import { useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useShopping } from "@/store/shopping";
import { type Product } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./ProductCard";
import { Cart, Wishlist } from "./Cart";
export function ShopPanel({
  products,
  groups,
}: {
  products: Product[];
  groups: Record<string, string>;
}) {
  const { panel, open, collection } = useShopping();

  const opener = useRef<HTMLElement | null>(null);
  const matches = products.filter((p) => {
    return !collection || p.collections.includes(collection);
  });
  return (
    <Dialog.Root
      open={!!panel}
      onOpenChange={(value) => {
        if (!value) {
          open(null);
        }
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-black/45" />
        <Dialog.Content
          onOpenAutoFocus={() => {
            opener.current =
              document.activeElement instanceof HTMLElement
                ? document.activeElement
                : null;
            if (panel === "search") {
              requestAnimationFrame(() =>
                document
                  .querySelector<HTMLInputElement>(
                    '[aria-label="Search products"][aria-controls]',
                  )
                  ?.focus(),
              );
            }
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
          aria-describedby={undefined}
          className={
            "fixed right-0 z-30 w-full max-w-2xl overflow-y-auto bg-background p-gutter sm:p-8 " +
            (panel === "search"
              ? "top-0 max-h-[92dvh] sm:top-3 sm:right-4 sm:shadow-xl"
              : "inset-y-0")
          }
        >
          <div className="mb-6 flex items-center justify-between">
            <Dialog.Title className="font-display text-4xl">
              {panel === "cart"
                ? "Your cart"
                : panel === "search"
                  ? "Search"
                  : panel === "saved"
                    ? "Wishlist"
                    : collection
                      ? groups[collection]
                      : "All pieces"}
            </Dialog.Title>
            <Dialog.Close asChild>
              <Button variant="ghost" size="icon" aria-label="Close">
                <X />
              </Button>
            </Dialog.Close>
          </div>
          {panel === "search" ? (
            <Suggestions />
          ) : panel === "cart" ? (
            <Cart products={products} drawer />
          ) : panel === "saved" ? (
            <Wishlist products={products} drawer />
          ) : matches.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8">
              {matches.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p role="status">No matching pieces.</p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
