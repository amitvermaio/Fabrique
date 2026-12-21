"use client";
import Link from "next/link";
import {
  Menu,
  X,
  Search,
  Heart,
  ShoppingBag,
  UserRound,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useShopping } from "@/store/shopping";

const links = [
  ["Shop", "/shop"],
  ["New arrivals", "arrivals"],
  ["Collections", "collections"],
  ["Bestsellers", "bestsellers"],
  ["Our story", "story"],
];
export function Header({ name }: { name: string }) {
  const [menu, setMenu] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  const { open, quantities, saved } = useShopping();
  const count = Object.values(quantities).reduce((n, x) => n + x, 0);
  return (
    <header
      id="top"
      onKeyDown={(e) => {
        if (e.key === "Escape" && menu) {
          setMenu(false);
          e.currentTarget
            .querySelector<HTMLButtonElement>('[aria-controls="navigation"]')
            ?.focus();
        }
      }}
      className="flex flex-wrap items-center justify-between gap-y-2 px-gutter py-3 lg:py-4"
    >
      <Button
        className="order-1 -ml-3 lg:hidden"
        size="icon"
        variant="ghost"
        aria-label="Menu"
        aria-expanded={menu}
        aria-controls="navigation"
        onClick={() => setMenu(!menu)}
      >
        {menu ? <X /> : <Menu />}
      </Button>
      <Link
        href="/"
        className="order-2 mr-auto max-[340px]:text-2xl font-display text-3xl tracking-[-0.045em] lg:mr-12 lg:text-[2.65rem]"
      >
        {name}
      </Link>
      <nav
        id="navigation"
        aria-label="Main"
        className={`${menu ? "flex" : "hidden"} order-4 w-full flex-col items-start border-t text-sm font-medium lg:order-3 lg:flex lg:w-auto lg:flex-row lg:gap-5 lg:border-0`}
      >
        {links.map(([title, id]) => (
          <a
            className="flex min-h-11 items-center underline-offset-4 hover:underline"
            href={id.startsWith("/") ? id : "/#" + id}
            key={id}
            onClick={() => setMenu(false)}
          >
            {title}
          </a>
        ))}
      </nav>
      <div className="order-3 -mr-2 flex sm:gap-1 lg:order-4 lg:ml-auto max-[390px]:[&_button]:w-9 max-[390px]:[&_a]:w-9">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Search"
          onClick={() => open("search")}
        >
          <Search />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Toggle dark mode"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
        >
          <Moon className="dark:hidden" />
          <Sun className="hidden dark:block" />
        </Button>
        <Button variant="ghost" size="icon" asChild>
          <Link href="/account" aria-label="Account" prefetch={false}>
            <UserRound />
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Wishlist"
          onClick={() => open("saved")}
        >
          <Heart fill={saved.length ? "currentColor" : "none"} />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
          aria-label={
            count
              ? "Cart, " + count + (count === 1 ? " item" : " items")
              : "Cart, empty"
          }
          onClick={() => open("cart")}
        >
          <ShoppingBag />
          {count > 0 && (
            <span className="absolute top-0 right-0 rounded-full bg-foreground px-1.5 text-[11px] text-background">
              {count}
            </span>
          )}
        </Button>
      </div>
    </header>
  );
}
