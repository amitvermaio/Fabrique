import { ArrowUp } from "lucide-react";
export function Footer() {
  return (
    <footer className="flex flex-wrap items-center justify-between gap-4 border-t px-gutter py-7 text-sm">
      <span className="font-display text-3xl tracking-tight">Fabrique</span>
      <span className="order-last w-full text-muted-foreground sm:order-none sm:w-auto">
        © 2026 Fabrique
      </span>
      <a
        href="#top"
        className="inline-flex min-h-11 items-center gap-3 hover:underline"
      >
        Back to top <ArrowUp size={16} />
      </a>
    </footer>
  );
}
