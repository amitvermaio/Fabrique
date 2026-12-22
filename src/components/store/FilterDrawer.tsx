"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Minus, Plus, SlidersHorizontal, X } from "lucide-react";
import { useId, useState, type ReactNode } from "react";
import { sizeOrder } from "@/lib/catalog";
import { matchVariants, type FacetRow } from "@/lib/listing";
import { filtersSchema, type Filters } from "@/schemas/catalog";
import { PriceRange } from "./PriceRange";
import s from "./Listing.module.css";

export function sortLabels(
  path: string,
  q: string,
): [Filters["sort"], string][] {
  return [
    [
      "featured",
      q
        ? "Relevance"
        : path === "/bestsellers"
          ? "Bestselling"
          : path === "/new-arrivals"
            ? "Latest arrivals"
            : "Featured",
    ],
    ["newest", "Newest"],
    ["price-low", "Price: low to high"],
    ["price-high", "Price: high to low"],
    ["rating", "Highest rated"],
  ];
}

function Fold({
  title,
  children,
  initial = false,
}: {
  title: string;
  children: ReactNode;
  initial?: boolean;
}) {
  const id = useId();
  const [open, set] = useState(initial);
  return (
    <section className="border-b">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => set(!open)}
          className="flex min-h-14 w-full items-center justify-between font-medium hover:text-accent"
        >
          {title}
          {open ? <Minus size={18} /> : <Plus size={18} />}
        </button>
      </h3>
      <div id={id} hidden={!open} className="pb-5">
        {children}
      </div>
    </section>
  );
}

const shades: Record<string, string> = {
  "sky blue": "#a5c7df",
  chalk: "#f7f6ed",
  indigo: "#334974",
  olive: "#666b42",
  stone: "#b7ac9f",
  tobacco: "#935e3d",
  natural: "#e9dfce",
  graphite: "#505156",
  ink: "#202937",
  camel: "#c09361",
  sage: "#a2ad91",
  sand: "#d3bb98",
  "mid blue": "#517799",
  bronze: "#a7734b",
  cloud: "#e8ecf1",
  mango: "#ffa83b",
  denim: "#497196",
  pine: "#2e5744",
  "blue check": "#729ab8",
  sky: "#9fcce9",
  butter: "#f6df96",
  mustard: "#cfa52c",
  ecru: "#e0d2b2",
  cognac: "#99532d",
  oat: "#d5c5b1",
  charcoal: "#424449",
  burgundy: "#702d42",
  tortoise: "#765032",
  rose: "#cc8089",
};

type Props = {
  heading: string;
  filters: Filters;
  count: number;
  total: number;
  rows: FacetRow[];
  apply: (next: Filters) => void;
  sorts: ReturnType<typeof sortLabels>;
};
export function FilterDrawer(props: Props) {
  const [open, set] = useState(false);
  return (
    <Dialog.Root open={open} onOpenChange={set}>
      <Dialog.Trigger className="inline-flex min-h-11 items-center gap-2 justify-self-start font-medium hover:text-accent">
        <SlidersHorizontal size={17} /> Filters
        {props.count > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-ink text-xs text-white">
            {props.count}
          </span>
        )}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-ink/40" />
        <Dialog.Content className={s.drawer} aria-describedby={undefined}>
          <Form
            {...props}
            apply={(next) => {
              set(false);
              props.apply(next);
            }}
          />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Form({ heading, filters, rows, total, apply, sorts }: Props) {
  const [draft, set] = useState(filters);
  const change = (patch: Partial<Filters>) => set({ ...draft, ...patch });
  const live = rows.filter((row) => matchVariants(row, draft).length).length;
  const variants = rows.flatMap((row) => row.variants);
  const unique = (values: (string | undefined)[]) =>
    [...new Set(values.filter((v): v is string => !!v))].sort();
  const options = {
    type: unique(rows.map((r) => r.type)),
    size: unique(variants.map((v) => v.size)).sort(
      (a, b) => sizeOrder.indexOf(a) - sizeOrder.indexOf(b),
    ),
    color: unique(variants.map((v) => v.color)),
    brand: unique(rows.map((r) => r.brand)),
  };
  const ceiling = variants.reduce(
    (n, v) => Math.max(n, Math.ceil(v.price / 100)),
    1,
  );
  const invalid = !!(
    draft.min &&
    draft.max &&
    Number(draft.min) > Number(draft.max)
  );
  return (
    <form
      className="flex h-full flex-col text-sm"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalid) apply(draft);
      }}
    >
      <div className="flex items-center justify-between gap-2 border-b px-6 py-5">
        <Dialog.Title className="min-w-0 wrap-anywhere font-display text-3xl leading-tight">
          {heading}{" "}
          <span className="whitespace-nowrap text-lg text-muted-foreground">
            · {total} {total === 1 ? "product" : "products"}
          </span>
        </Dialog.Title>
        <Dialog.Close
          className="grid size-11 shrink-0 place-items-center hover:bg-muted"
          aria-label="Close filters"
        >
          <X size={21} />
        </Dialog.Close>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6">
        <Fold title="Sort">
          {sorts.map(([value, label]) => (
            <label key={value} className={s.option}>
              <input
                type="radio"
                name="sort"
                checked={draft.sort === value}
                onChange={() => change({ sort: value })}
              />
              {label}
            </label>
          ))}
        </Fold>
        {(["type", "size", "color", "brand"] as const).map((key) => (
          <Fold
            key={key}
            title={
              {
                type: "Product type",
                size: "Size",
                color: "Colour",
                brand: "Brand",
              }[key]
            }
            initial={key === "size" || !!draft[key].length}
          >
            <div
              className={
                key === "size"
                  ? "flex flex-wrap gap-2"
                  : "grid grid-cols-2 gap-x-3"
              }
            >
              {options[key].map((value) => {
                const checked = draft[key].includes(value);
                return (
                  <label
                    className={key === "size" ? s.size : s.option}
                    key={value}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        change({
                          [key]: checked
                            ? draft[key].filter((x) => x !== value)
                            : [...draft[key], value],
                        })
                      }
                      className={key === "size" ? "sr-only" : undefined}
                    />
                    {key === "color" && (
                      <span
                        aria-hidden="true"
                        className="size-5 shrink-0 rounded-full border border-black/20 bg-muted"
                        style={{
                          backgroundColor: shades[value.toLowerCase()] ?? value,
                        }}
                      />
                    )}
                    {value}
                  </label>
                );
              })}
              {!options[key].length && <p>No options available</p>}
            </div>
          </Fold>
        ))}
        <Fold title="Price" initial={!!(draft.min || draft.max)}>
          <PriceRange
            draft={draft}
            change={change}
            ceiling={ceiling}
            invalid={invalid}
          />
        </Fold>
        <Fold title="Rating" initial={!!draft.rating}>
          {(["", "5", "4", "3", "2", "1"] as const).map((rating) => (
            <label key={rating} className={s.option}>
              <input
                type="radio"
                name="rating"
                checked={(draft.rating ?? "") === rating}
                onChange={() => change({ rating: rating || undefined })}
              />
              {rating ? rating + " stars & up" : "All ratings"}
            </label>
          ))}
        </Fold>
        <Fold title="Availability" initial={!!draft.stock}>
          <label className={s.option}>
            <input
              type="checkbox"
              checked={!!draft.stock}
              onChange={(e) =>
                change({ stock: e.target.checked ? "1" : undefined })
              }
            />
            In stock only
          </label>
        </Fold>
        <Fold title="Discount" initial={!!draft.discount}>
          {(["", "1", "10", "20", "30", "40", "50"] as const).map(
            (discount) => (
              <label key={discount} className={s.option}>
                <input
                  type="radio"
                  name="discount"
                  checked={(draft.discount ?? "") === discount}
                  onChange={() => change({ discount: discount || undefined })}
                />
                {!discount
                  ? "All prices"
                  : discount === "1"
                    ? "On sale"
                    : discount + "% off or more"}
              </label>
            ),
          )}
        </Fold>
      </div>
      <div className="flex items-center gap-6 border-t p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]">
        <button
          type="button"
          className="min-h-11 underline underline-offset-4"
          onClick={() => set(filtersSchema.parse({ q: filters.q }))}
        >
          Clear all
        </button>
        <button
          disabled={invalid}
          type="submit"
          className="h-12 flex-1 rounded-sm bg-ink font-medium text-white hover:bg-accent disabled:opacity-50"
        >
          <span aria-live="polite">
            Show {live} {live === 1 ? "result" : "results"}
          </span>
        </button>
      </div>
    </form>
  );
}
