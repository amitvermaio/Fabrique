"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search } from "lucide-react";
import { useShopping } from "@/store/shopping";
import { useDiscovery } from "@/store/discovery";
const key = "fabrique-recent-searches";
let session: string[] = [];
function allowed() {
  return useDiscovery.getState().consent === "yes";
}
function history(): string[] {
  try {
    if (!allowed()) return session;
    const data: unknown = JSON.parse(localStorage.getItem(key) ?? "[]");
    return Array.isArray(data)
      ? data.filter((q) => typeof q === "string").slice(0, 6)
      : [];
  } catch {
    return [];
  }
}
function remember(query: string) {
  if (query.length < 2) return;
  try {
    if (!allowed()) {
      session = [query, ...session.filter((s) => s !== query)].slice(0, 6);
      return;
    }
    localStorage.setItem(
      key,
      JSON.stringify(
        [query, ...history().filter((s) => s !== query)].slice(0, 6),
      ),
    );
  } catch {}
}
export function RememberSearch({ query }: { query: string }) {
  useEffect(() => remember(query), [query]);
  return null;
}
type Hit = { slug: string; title: string };
export function Suggestions({
  inline = false,
  expanded = true,
  dismiss,
}: { inline?: boolean; expanded?: boolean; dismiss?: () => void } = {}) {
  const [value, setValue] = useState("");
  const [recent, update] = useState(history);
  const [hits, setHits] = useState<Hit[]>([]);
  const [active, setActive] = useState(-1);
  const [state, setState] = useState("idle");
  const query = value.trim();
  const open = useShopping((s) => s.open);
  const router = useRouter();
  const close = () => {
    remember(query);
    if (inline) change("");
    dismiss?.();
    open(null);
  };
  useEffect(() => {
    if (query.length < 2) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const response = await fetch(
          "/api/search?q=" + encodeURIComponent(query),
          { signal: controller.signal },
        );
        if (response.status === 429) {
          if (!controller.signal.aborted) setState("limited");
          return;
        }
        if (!response.ok) throw Error();
        const items: Hit[] = await response.json();
        if (!controller.signal.aborted) {
          setHits(items);
          setState("done");
        }
      } catch {
        if (!controller.signal.aborted) setState("error");
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);
  function change(v: string) {
    setValue(v);
    if (v.trim() === query) return;
    setHits([]);
    setActive(-1);
    setState(v.trim().length >= 2 ? "loading" : "idle");
  }
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (query.length < 2) return;
        close();
        router.push(
          active >= 0
            ? "/product/" + hits[active].slug
            : "/search?q=" + encodeURIComponent(query),
        );
      }}
    >
      <div className="flex border-b border-foreground">
        <input
          type="search"
          role="combobox"
          aria-expanded={expanded && hits.length > 0}
          aria-label="Search products"
          aria-controls={inline ? "inline-suggestions" : "suggestions"}
          onFocus={() => update(history())}
          aria-autocomplete="list"
          aria-activedescendant={
            active >= 0
              ? (inline ? "inline-option-" : "option-") + active
              : undefined
          }
          className="h-12 min-w-0 flex-1 px-2"
          placeholder={inline ? "Search" : "Search clothing and accessories"}
          minLength={2}
          maxLength={100}
          required
          value={value}
          onChange={(e) => change(e.target.value)}
          onKeyDown={(e) => {
            if (hits.length && ["ArrowDown", "ArrowUp"].includes(e.key)) {
              e.preventDefault();
              setActive((i) =>
                e.key === "ArrowDown"
                  ? (i + 1) % hits.length
                  : i <= 0
                    ? hits.length - 1
                    : i - 1,
              );
            }
          }}
        />
        <button hidden={inline} aria-label="Submit search" className="px-4">
          <Search size={18} />
        </button>
      </div>
      <div
        role={inline ? "dialog" : undefined}
        aria-label={inline ? "Search suggestions" : undefined}
        hidden={!expanded}
        onMouseDown={(e) => {
          if (inline) e.preventDefault();
        }}
      >
        <div role="status" className="mt-4 text-sm text-muted-foreground">
          {state === "loading"
            ? "Searching…"
            : state === "limited"
              ? "Too many searches. Please wait a minute."
              : state === "error"
                ? "Suggestions unavailable. Press Enter to search."
                : state === "done" && !hits.length
                  ? "No results. Try one of these searches."
                  : query.length === 1
                    ? "Enter another character."
                    : ""}
        </div>
        <ul
          id={inline ? "inline-suggestions" : "suggestions"}
          hidden={!hits.length}
          role="listbox"
          aria-label="Product suggestions"
        >
          {hits.map((hit, i) => (
            <li
              key={hit.slug}
              id={(inline ? "inline-option-" : "option-") + i}
              role="option"
              aria-selected={active === i}
              className="aria-selected:bg-muted"
            >
              <Link
                tabIndex={-1}
                href={"/product/" + hit.slug}
                onClick={close}
                className="flex justify-between border-b p-4"
              >
                {hit.title}
                <ArrowUpRight size={17} />
              </Link>
            </li>
          ))}
        </ul>
        {query.length >= 2 && (
          <button className="mt-3 py-3 underline underline-offset-4">
            View all results for “{query}”
          </button>
        )}
        {expanded && !query && recent.length > 0 && (
          <div className="my-6">
            <div className="flex justify-between">
              <h3>Recent searches</h3>
              <button
                type="button"
                className="text-sm underline"
                onClick={() => {
                  update([]);
                  try {
                    session = [];
                    localStorage.removeItem(key);
                  } catch {}
                }}
              >
                Clear
              </button>
            </div>
            {recent.map((q) => (
              <Link
                key={q}
                href={"/search?q=" + encodeURIComponent(q)}
                onClick={close}
                className="block py-2"
              >
                {q}
              </Link>
            ))}
          </div>
        )}
        {!hits.length && (
          <div className="mt-6 flex flex-wrap gap-3">
            {["Linen", "Trench", "Denim", "Knit"].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => change(q)}
                className="rounded-full bg-muted px-4 py-3 text-sm"
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>
    </form>
  );
}
