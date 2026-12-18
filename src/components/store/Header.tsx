"use client";
import Link from "next/link";
import {
  Menu,
  X,
  Search,
  ShoppingBag,
  UserRound,
  Sun,
  Moon,
} from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Story, stories } from "./Story";

export function Header() {
  const [open, setOpen] = useState(false);
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <header
      id="top"
      className="flex flex-wrap items-center justify-between gap-y-2 px-gutter py-3 lg:py-5"
    >
      <Button
        className="order-1 -ml-3 lg:hidden"
        size="icon"
        variant="ghost"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls="navigation"
        onClick={() => setOpen(!open)}
      >
        {open ? <X /> : <Menu />}
      </Button>
      <Link
        href="/"
        className="order-2 mr-auto font-display text-3xl tracking-[-0.045em] lg:mr-12 lg:text-[2.65rem]"
      >
        Fabrique
      </Link>
      <nav
        id="navigation"
        aria-label="Main"
        className={`${open ? "flex" : "hidden"} order-4 w-full justify-around gap-3 lg:order-3 lg:flex lg:w-auto lg:gap-8`}
      >
        {(Object.keys(stories) as (keyof typeof stories)[]).map((name) => (
          <Story key={name} name={name} />
        ))}
      </nav>
      <div className="order-3 -mr-2 flex items-center sm:gap-1 lg:order-4 lg:ml-auto">
        <Button
          variant="ghost"
          size="icon"
          aria-label="Search"
          className="lg:mr-4 lg:w-44 lg:justify-start lg:rounded-full lg:bg-muted lg:px-4 lg:text-muted-foreground"
          onClick={() => toast("Search will open with the catalogue.")}
        >
          <Search />
          <span className="hidden lg:inline">Search</span>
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
        <Button
          variant="ghost"
          size="icon"
          aria-label="Account"
          onClick={() => toast("Account sign-in is coming soon.")}
        >
          <UserRound />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Cart, empty"
          onClick={() => toast("Your cart is empty.")}
        >
          <ShoppingBag />
        </Button>
      </div>
    </header>
  );
}
