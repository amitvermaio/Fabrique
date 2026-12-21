import Link from "next/link";
import { title } from "@/lib/admin";
export function Panel({
  heading,
  children,
}: {
  heading: string;
  children: React.ReactNode;
}) {
  return (
    <section className="min-w-0 space-y-4 rounded-lg border p-5 sm:p-6">
      <h2 className="font-display text-3xl">{heading}</h2>
      {children}
    </section>
  );
}
export function Badge({ value }: { value: string }) {
  return (
    <span
      className={
        "inline-flex whitespace-nowrap rounded-full px-3 py-1 text-xs " +
        (["paid", "succeeded", "delivered"].includes(value)
          ? "bg-emerald-100 text-emerald-900"
          : ["cancelled", "failed"].includes(value)
            ? "bg-rose-100 text-rose-900"
            : "bg-muted")
      }
    >
      {title(value)}
    </span>
  );
}
export function Pager({
  page,
  pages,
  href,
}: {
  page: number;
  pages: number;
  href: (p: number) => string;
}) {
  if (pages <= 1 && page === 1) return null;
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-end gap-6"
    >
      {page > 1 && (
        <Link
          prefetch={false}
          href={href(Math.min(page - 1, pages || 1))}
          className="underline"
        >
          Previous
        </Link>
      )}
      <span>
        Page {page} of {pages || 1}
      </span>
      {page < pages && (
        <Link prefetch={false} href={href(page + 1)} className="underline">
          Next
        </Link>
      )}
    </nav>
  );
}
