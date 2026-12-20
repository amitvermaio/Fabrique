import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Pager } from "./Report";
import { title } from "@/lib/admin";
type Page = {
  page: number;
  pages: number;
  q: string;
  filter: string;
  total: number;
};
export function Registry({
  heading,
  path,
  page,
  options = [],
  controls,
  children,
}: {
  heading: string;
  path: string;
  page: Page;
  options?: string[];
  controls?: React.ReactNode;
  children: React.ReactNode;
}) {
  const href = "/admin/" + path;
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-5xl">
          {heading}{" "}
          <span className="text-2xl text-muted-foreground">{page.total}</span>
        </h1>
        {controls}
      </header>
      <form
        key={page.q + page.filter}
        className="flex flex-wrap gap-3 rounded-lg bg-muted p-4"
        action={href}
      >
        <input
          type="search"
          name="q"
          aria-label={"Search " + heading}
          placeholder={"Search " + heading.toLowerCase()}
          maxLength={100}
          defaultValue={page.q}
          className="h-11 min-w-0 grow rounded bg-background px-3"
        />
        {options.length > 0 && (
          <select
            name="filter"
            aria-label="Filter"
            defaultValue={page.filter}
            className="rounded bg-background px-3"
          >
            <option value="">All</option>
            {options.map((o) => (
              <option key={o} value={o}>
                {title(o)}
              </option>
            ))}
          </select>
        )}
        <Button>Apply</Button>
        <Button variant="link" asChild>
          <Link prefetch={false} href={href}>
            Clear
          </Link>
        </Button>
      </form>
      {page.total ? (
        <div className="divide-y border-y">{children}</div>
      ) : (
        <p className="py-10 text-center text-muted-foreground">
          No records found. Try clearing the filters.
        </p>
      )}
      <Pager
        page={page.page}
        pages={page.pages}
        href={(n) =>
          href +
          "?" +
          new URLSearchParams({
            page: String(n),
            q: page.q,
            filter: page.filter,
          })
        }
      />
    </>
  );
}
