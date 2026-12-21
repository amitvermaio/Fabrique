"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import * as Dialog from "@radix-ui/react-dialog";
import {
  LayoutDashboard,
  Boxes,
  Shirt,
  Users,
  TicketPercent,
  Truck,
  MessagesSquare,
  Undo2,
  CreditCard,
  Package,
  History,
  SlidersHorizontal,
  Menu,
  Search,
  Moon,
  Sun,
  Store,
  X,
  Mail,
  LogOut,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { signOut } from "@/server/actions/auth";
const links = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/orders", label: "Orders", icon: Package },
  { href: "/admin/payments", label: "Payments", icon: CreditCard },
  {
    href: "/admin/products",
    label: "Products",
    icon: Shirt,
  },
  { href: "/admin/inventory", label: "Inventory", icon: Boxes },
  { href: "/admin/customers", label: "Customers", icon: Users },
  { href: "/admin/coupons", label: "Coupons", icon: TicketPercent },
  { href: "/admin/shipping", label: "Shipping", icon: Truck },
  { href: "/admin/reviews", label: "Reviews & Q&A", icon: MessagesSquare },
  { href: "/admin/returns", label: "Returns", icon: Undo2 },
  { href: "/admin/settings", label: "Store settings", icon: SlidersHorizontal },
  { href: "/admin/messages", label: "Messages", icon: Mail },
  { href: "/admin/audit", label: "Audit log", icon: History },
  { href: "/", label: "Storefront", icon: Store },
];
export function AdminShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { resolvedTheme, setTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  function show(value: boolean) {
    setQuery("");
    setOpen(value);
  }
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show(true);
      }
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  const orderId = path.split("/")[3];
  const active = links.find(
    (l) =>
      path === l.href ||
      (l.href !== "/admin" && l.href !== "/" && path.startsWith(l.href + "/")),
  );
  function navigation(search = "") {
    return (
      <nav aria-label="Studio" className="grid gap-1">
        {links
          .filter((l) =>
            l.label.toLowerCase().includes(search.trim().toLowerCase()),
          )
          .map(({ label, href, icon: Icon }) => (
            <Link
              prefetch={false}
              key={href}
              href={href}
              onClick={() => show(false)}
              aria-current={active?.href === href ? "page" : undefined}
              className="flex items-center gap-3 rounded-md p-3 hover:bg-muted aria-[current]:bg-accent aria-[current]:text-accent-foreground"
            >
              <Icon size={18} />
              {label}
            </Link>
          ))}
      </nav>
    );
  }
  const logout = (
    <form action={signOut}>
      <Button variant="ghost">
        <LogOut />
        Sign out
      </Button>
    </form>
  );
  return (
    <div className="min-h-dvh text-sm lg:grid lg:grid-cols-[230px_minmax(0,1fr)]">
      <a
        href="#studio"
        className="sr-only focus:not-sr-only focus:absolute focus:z-30 focus:bg-background focus:p-4"
      >
        Skip to content
      </a>
      <aside className="sticky top-0 hidden h-dvh flex-col gap-6 overflow-y-auto border-r p-5 lg:flex">
        <Link
          prefetch={false}
          href="/admin"
          className="px-3 pt-3 font-display text-4xl"
        >
          Fabrique
          <span className="mt-2 block font-sans text-sm font-medium text-muted-foreground">
            Owner studio
          </span>
        </Link>
        {navigation()}
        <div className="mt-auto">{logout}</div>
      </aside>
      <div className="min-w-0">
        <header className="flex items-center gap-1 border-b px-2 py-3 sm:px-7">
          <Dialog.Root open={open} onOpenChange={show}>
            <Dialog.Trigger asChild>
              <Button
                className="lg:hidden"
                variant="ghost"
                size="icon"
                aria-label="Open navigation"
              >
                <Menu />
              </Button>
            </Dialog.Trigger>
            <Dialog.Portal>
              <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
              <Dialog.Content
                aria-describedby={undefined}
                className="fixed top-[10dvh] left-1/2 z-50 max-h-[80dvh] w-[92vw] max-w-lg -translate-x-1/2 space-y-3 overflow-auto rounded-lg bg-background p-5 text-sm"
              >
                <Dialog.Title className="font-display text-3xl">
                  Fabrique studio
                </Dialog.Title>
                <form action="/admin/orders" onSubmit={() => setOpen(false)}>
                  <input
                    className="h-12 w-full rounded border px-3"
                    aria-label="Find a page or search orders"
                    placeholder="Find a page or search orders…"
                    name="q"
                    value={query}
                    maxLength={120}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                  {query.trim() && (
                    <Button className="mt-2 w-full">Search orders</Button>
                  )}
                </form>
                {navigation(query)}
                {logout}
                <Dialog.Close
                  className="absolute right-3 top-3 p-3 hover:bg-muted"
                  aria-label="Close"
                >
                  <X />
                </Dialog.Close>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
          <nav
            aria-label="Breadcrumbs"
            className="mr-auto flex min-w-0 items-center gap-2 truncate"
          >
            <Link
              prefetch={false}
              className="hidden text-muted-foreground sm:block"
              href="/admin"
            >
              Studio{" "}
              <span aria-hidden="true" className="ml-2">
                /
              </span>
            </Link>
            {active && (
              <Link prefetch={false} href={active.href}>
                {active.label}
              </Link>
            )}
            {orderId && <span>/ {orderId.slice(0, 8)}</span>}
          </nav>
          <Button
            variant="ghost"
            aria-label="Search studio"
            className="px-3"
            onClick={() => show(true)}
          >
            <Search />
            <span className="hidden sm:inline">
              Search　<kbd className="rounded border p-1 text-xs">⌘ K</kbd>
            </span>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Toggle dark mode"
            onClick={() =>
              setTheme(resolvedTheme === "dark" ? "light" : "dark")
            }
          >
            <Moon className="dark:hidden" />
            <Sun className="hidden dark:block" />
          </Button>
        </header>
        <main
          id="studio"
          tabIndex={-1}
          className="mx-auto max-w-[1500px] space-y-7 px-4 py-8 sm:px-8 xl:p-12"
        >
          {children}
        </main>
      </div>
    </div>
  );
}
