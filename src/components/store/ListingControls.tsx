"use client";
import * as Dialog from "@radix-ui/react-dialog";
import { SlidersHorizontal, X } from "lucide-react";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { listingHref } from "@/lib/listing";
import type { Filters } from "@/schemas/catalog";

export function Sort({ path, filters }: { path: string; filters: Filters }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <label className="flex min-w-0 items-center gap-2 text-sm">
      <span className="sr-only">Sort by</span>
      <select
        className="h-11 min-w-0 max-w-32 sm:max-w-44 bg-background text-sm"
        value={filters.sort}
        disabled={pending}
        onChange={(e) => {
          const sort = e.target.value as Filters["sort"];
          start(() =>
            router.push(listingHref(path, { ...filters, sort, page: 1 })),
          );
        }}
      >
        <option value="featured">{filters.q ? "Relevance" : "Featured"}</option>
        <option value="newest">Newest</option>
        <option value="price-low">Price: low to high</option>
        <option value="price-high">Price: high to low</option>
        <option value="rating">Highest rated</option>
      </select>
    </label>
  );
}
type Props = {
  path: string;
  filters: Filters;
  options: Record<"size" | "color" | "brand", string[]>;
};
function Form({ path, filters: f, options }: Props) {
  return (
    <form method="get" action={path} className="text-sm">
      {f.q && <input type="hidden" name="q" value={f.q} />}
      <input type="hidden" name="sort" value={f.sort} />
      <label className="flex min-h-12 items-center gap-3">
        <input
          className="size-4 accent-foreground"
          type="checkbox"
          name="stock"
          value="1"
          defaultChecked={!!f.stock}
        />
        In stock only
      </label>
      {(["size", "color", "brand"] as const).map((key) => (
        <details
          key={key}
          open={key === "size" || f[key].length > 0}
          className="border-t py-4"
        >
          <summary className="cursor-pointer font-medium capitalize">
            {key}
          </summary>
          <div className="mt-4 flex max-h-60 flex-wrap gap-2 overflow-auto p-1">
            {options[key].map((value) => (
              <label
                key={value}
                className="relative flex min-h-10 min-w-10 cursor-pointer items-center justify-center border border-input hover:border-foreground px-3 has-checked:bg-foreground has-checked:text-background has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
              >
                <input
                  type="checkbox"
                  name={key}
                  value={value}
                  defaultChecked={f[key].includes(value)}
                  className="sr-only"
                />
                {value}
              </label>
            ))}
          </div>
        </details>
      ))}
      <fieldset className="border-t py-4">
        <legend className="float-left mb-3 w-full font-medium">
          Price (₹)
        </legend>
        <div className="flex gap-2">
          {(["min", "max"] as const).map((key) => (
            <input
              key={key}
              type="number"
              aria-label={key === "min" ? "Minimum price" : "Maximum price"}
              placeholder={key === "min" ? "Min" : "Max"}
              className="h-11 min-w-0 w-1/2 border px-2"
              min="0"
              max="9999999"
              step="0.01"
              name={key}
              defaultValue={f[key]}
            />
          ))}
        </div>
      </fieldset>
      <label className="block border-t py-4 font-medium">
        Rating
        <select
          name="rating"
          defaultValue={f.rating ?? ""}
          className="mt-3 block h-11 w-full border bg-background px-2 font-normal"
        >
          <option value="">All ratings</option>
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              {n} stars &amp; up
            </option>
          ))}
        </select>
      </label>
      <Button className="w-full">Apply filters</Button>
    </form>
  );
}
export function ListingControls(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <aside className="hidden lg:block">
        <Form {...props} />
      </aside>
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Trigger className="flex h-11 items-center gap-2 text-sm lg:hidden">
          <SlidersHorizontal size={16} />
          Filters
        </Dialog.Trigger>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-y-0 left-0 z-50 w-[min(90vw,24rem)] overflow-auto bg-background p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="font-display text-4xl">
                Filters
              </Dialog.Title>
              <Dialog.Close aria-label="Close filters" className="p-3">
                <X />
              </Dialog.Close>
            </div>
            <Form {...props} />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
