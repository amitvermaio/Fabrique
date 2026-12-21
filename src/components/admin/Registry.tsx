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
        <h1 className="page-title">
          {heading}{" "}
          <span className="text-2xl text-muted-foreground">{page.total}</span>
        </h1>
        {controls}
      </header>
      <form
        key={page.q + page.filter}
        className="grid grid-cols-2 gap-3 sm:flex sm:flex-wrap rounded-lg bg-muted p-4"
        action={href}
      >
        <input
          type="search"
          name="q"
          aria-label={"Search " + heading}
          placeholder={"Search " + heading.toLowerCase()}
          maxLength={100}
          defaultValue={page.q}
          className="col-span-2 h-11 min-w-0 grow rounded border bg-background px-3"
        />
        {options.length > 0 && (
          <select
            name="filter"
            aria-label="Filter"
            defaultValue={page.filter}
            className="col-span-2 h-11 rounded border bg-background px-3"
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
          {page.q || page.filter ? (
            <>
              No matches for these filters.{" "}
              <Link className="underline underline-offset-4" href={href}>
                Clear filters
              </Link>
            </>
          ) : (
            ({
              returns:
                "Customer return requests will appear here when submitted.",
              reviews:
                "Customer reviews and questions will appear here for moderation.",
              inventory: "Add a product with variants to start tracking stock.",
              products: "Choose New product to add your first piece.",
              customers:
                "Customers will appear here when they create an account.",
            }[path] ?? "No records yet.")
          )}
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
