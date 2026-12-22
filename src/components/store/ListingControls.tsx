"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from "react";
import { ArrowLeft, ArrowRight, ChevronDown, X } from "lucide-react";
import { listingHref, type FacetRow } from "@/lib/listing";
import type { Filters } from "@/schemas/catalog";
import { FilterDrawer, sortLabels } from "./FilterDrawer";
import s from "./Listing.module.css";

export function TileRail({
  children,
  text = false,
}: {
  children: ReactNode;
  text?: boolean;
}) {
  const track = useRef<HTMLDivElement>(null);
  const [edges, set] = useState({ left: false, right: false });
  useEffect(() => {
    const node = track.current!;
    function measure() {
      set({
        left: node.scrollLeft > 4,
        right: node.scrollWidth - node.clientWidth - node.scrollLeft > 2,
      });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    node.addEventListener("scroll", measure);
    const active = node.querySelector<HTMLElement>('[aria-current="page"]');
    if (active)
      node.scrollLeft =
        active.offsetLeft - (node.clientWidth - active.clientWidth) / 2;
    measure();
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", measure);
    };
  }, [children]);
  return (
    <nav
      className={text ? s.tabRail : "relative"}
      aria-label={text ? "Product types" : "Browse product types"}
    >
      <div ref={track} className={text ? s.tabs : s.rail}>
        {children}
      </div>
      {(["left", "right"] as const).map(
        (side) =>
          edges[side] && (
            <button
              key={side}
              type="button"
              className={s.step}
              style={{ [side]: 0 }}
              aria-label={side === "left" ? "Previous types" : "More types"}
              onClick={() => {
                const node = track.current!;
                node.scrollBy({
                  left: node.clientWidth * 0.8 * (side === "left" ? -1 : 1),
                  behavior: matchMedia("(prefers-reduced-motion: reduce)")
                    .matches
                    ? "instant"
                    : "smooth",
                });
              }}
            >
              {side === "left" ? (
                <ArrowLeft size={17} />
              ) : (
                <ArrowRight size={17} />
              )}
            </button>
          ),
      )}
    </nav>
  );
}

type Props = {
  path: string;
  heading: string;
  filters: Filters;
  tabs: { name: string; count: number }[];
  rows: FacetRow[];
  total: number;
  clear: string;
  children: ReactNode;
};

function chips(f: Filters) {
  return (
    [
      "type",
      "size",
      "color",
      "brand",
      "min",
      "max",
      "rating",
      "stock",
      "discount",
    ] as const
  ).flatMap((key) => {
    const current = f[key];
    return (Array.isArray(current) ? current : current ? [current] : []).map(
      (value) => ({
        key: key + "-" + value,
        label:
          key === "stock"
            ? "In stock"
            : key === "discount"
              ? value === "1"
                ? "On sale"
                : value + "% off or more"
              : key === "rating"
                ? value + "★ & up"
                : key === "min"
                  ? "From ₹" + value
                  : key === "max"
                    ? "Up to ₹" + value
                    : value,
        next: {
          ...f,
          page: 1,
          [key]: Array.isArray(current)
            ? current.filter((v) => v !== value)
            : undefined,
        },
      }),
    );
  });
}

const viewKey = "fabrique-view";

function subscribeView(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(viewKey, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(viewKey, onChange);
  };
}
function readView() {
  try {
    const raw = localStorage.getItem(viewKey);
    if (raw && /^[12],[234]$/.test(raw)) return raw;
  } catch {
    /* Storage may be disabled. */
  }
  return "2,4";
}
export function ListingControls({
  path,
  heading,
  filters: f,
  tabs,
  rows,
  total,
  clear,
  children,
}: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [fallback, setFallback] = useState<string>();
  const saved = useSyncExternalStore(subscribeView, readView, () => "2,4");
  const [small, large] = (fallback ?? saved).split(",").map(Number);
  const view = { small, large };
  function choose(key: "small" | "large", n: number) {
    const next = { ...view, [key]: n };
    const memoryView = [next.small, next.large].join(",");
    try {
      localStorage.setItem(viewKey, memoryView);
    } catch {
      setFallback(memoryView);
    }
    window.dispatchEvent(new Event(viewKey));
  }
  const selected = chips(f);
  const sorts = sortLabels(path, f.q);
  const update = (next: Filters) =>
    start(() =>
      router.push(listingHref(path, { ...next, page: 1 }), { scroll: false }),
    );
  return (
    <div data-small={view.small} data-large={view.large} className={s.results}>
      <div className={s.bar}>
        <FilterDrawer
          heading={heading}
          filters={f}
          rows={rows}
          count={selected.length}
          total={total}
          apply={update}
          sorts={sorts}
        />
        <TileRail text>
          {[
            { name: "", count: tabs.reduce((sum, t) => sum + t.count, 0) },
            ...tabs,
          ].map(({ name, count }) => (
            <Link
              key={name}
              prefetch={false}
              scroll={false}
              aria-current={
                (name ? f.type.includes(name) : !f.type.length)
                  ? "page"
                  : undefined
              }
              href={listingHref(path, {
                ...f,
                type: name ? [name] : [],
                page: 1,
              })}
            >
              {name || "All"} <span>({count})</span>
            </Link>
          ))}
        </TileRail>
        <div className={s.actions}>
          <label className="relative flex min-w-0 items-center">
            <select
              aria-label="Sort by"
              disabled={pending}
              className="h-11 w-full max-w-[9.5rem] appearance-none truncate bg-background pr-5 text-sm!"
              value={f.sort}
              onChange={(e) =>
                update({ ...f, sort: e.target.value as Filters["sort"] })
              }
            >
              {sorts.map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown
              className="pointer-events-none absolute right-0"
              size={15}
            />
          </label>
          {(["small", "large"] as const).map((key) => (
            <div
              key={key}
              role="group"
              aria-label="View"
              className={key === "small" ? s.small : s.large}
            >
              <span className="mr-1 hidden sm:inline">View</span>
              {(key === "large" ? [2, 3, 4] : [1, 2]).map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-label={n + (n === 1 ? " column" : " columns")}
                  title={n + " columns"}
                  aria-pressed={view[key] === n}
                  onClick={() => choose(key, n)}
                >
                  <span aria-hidden="true">
                    {Array.from({ length: n }, (_, i) => (
                      <i key={i} />
                    ))}
                  </span>
                </button>
              ))}
            </div>
          ))}
        </div>
      </div>
      {selected.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          {selected.map((chip) => (
            <Link
              prefetch={false}
              scroll={false}
              key={chip.key}
              className="inline-flex min-h-9 max-w-full items-center gap-2 rounded-full bg-muted px-3 wrap-anywhere hover:underline"
              aria-label={"Remove " + chip.label}
              href={listingHref(path, chip.next)}
            >
              {chip.label}
              <X size={14} />
            </Link>
          ))}
          <Link
            prefetch={false}
            className="p-2 underline underline-offset-4"
            href={clear}
          >
            Clear all
          </Link>
        </div>
      )}
      <div aria-busy={pending} className="pt-5 aria-busy:opacity-60">
        {children}
      </div>
    </div>
  );
}
