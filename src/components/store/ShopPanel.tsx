"use client";
import { useState, useRef } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X, Minus, Plus } from "lucide-react";
import { useShopping } from "@/store/shopping";
import { money, type Product } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { ProductCard, ProductPhoto } from "./ProductCard";

function Cart({ products }: { products: Product[] }) {
  const quantities = useShopping((s) => s.quantities);
  const update = useShopping((s) => s.setQuantity);
  const rows = products.flatMap((p) =>
    p.variants
      .filter((v) => quantities[v.id])
      .map((v) => ({ p, v, count: quantities[v.id] })),
  );
  return rows.length ? (
    <ul className="divide-y">
      {rows.map(({ p, v, count }) => (
        <li key={v.id} className="flex gap-4 py-5">
          <div className="relative w-24 shrink-0">
            <ProductPhoto product={p} />
          </div>
          <div>
            <p>{p.name}</p>
            <p className="text-sm text-muted-foreground">
              {v.size} · {v.color} · {money(v.price, v.currency)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <Button
                size="icon"
                variant="ghost"
                aria-label={"Decrease " + p.name}
                onClick={() => update(v.id, count - 1)}
              >
                <Minus />
              </Button>
              {count}
              <Button
                size="icon"
                variant="ghost"
                disabled={count >= Math.min(v.stock, 99)}
                aria-label={"Increase " + p.name}
                onClick={() => update(v.id, count + 1)}
              >
                <Plus />
              </Button>
              <button
                className="text-xs underline"
                onClick={() => update(v.id, 0)}
              >
                Remove
              </button>
            </div>
          </div>
        </li>
      ))}
    </ul>
  ) : (
    <p>Your cart is empty.</p>
  );
}

export function ShopPanel({
  products,
  groups,
}: {
  products: Product[];
  groups: Record<string, string>;
}) {
  const { panel, open, saved, collection } = useShopping();
  const [query, setQuery] = useState("");
  const opener = useRef<HTMLElement | null>(null);
  const matches = products.filter((p) => {
    if (panel === "search")
      return [p.name, p.description, ...p.variants.map((v) => v.color)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase().trim());
    if (panel === "saved") return saved.includes(p.id);
    return !collection || p.collections.includes(collection);
  });
  return (
    <Dialog.Root
      open={!!panel}
      onOpenChange={(value) => {
        if (!value) {
          open(null);
          setQuery("");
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
          }}
          onCloseAutoFocus={(e) => {
            e.preventDefault();
            opener.current?.focus();
          }}
          aria-describedby={undefined}
          className="fixed inset-y-0 right-0 z-30 w-full max-w-2xl overflow-y-auto bg-background p-gutter sm:p-8"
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
          {panel === "search" && (
            <input
              aria-label="Search products"
              type="search"
              placeholder="Search by name or colour"
              className="mb-6 h-12 w-full border-b bg-transparent px-2"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          )}
          {panel === "cart" ? (
            <Cart products={products} />
          ) : matches.length ? (
            <div className="grid grid-cols-2 gap-x-4 gap-y-8">
              {matches.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <p role="status">
              {panel === "saved"
                ? "Your wishlist is empty."
                : "No matching pieces."}
            </p>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
