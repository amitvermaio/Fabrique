"use client";
import Link from "next/link";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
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
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { useShopping } from "@/store/shopping";
import { CookiePreferences } from "./CookiePreferences";
import { Suggestions } from "./Suggestions";
import s from "./Header.module.css";

const links = [
  ["New arrivals", "arrivals"],
  ["Collections", "collections"],
  ["Bestsellers", "bestsellers"],
];
const messages = [
  "New arrivals from the Coastal Edit",
  "Save your favourites to your wishlist",
  "Discover the Summer Linen edit",
];
function Announcement() {
  const [i, set] = useState(0);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const id = setInterval(() => {
      if (!motion.matches && !document.hidden)
        set((v) => (v < 0 ? v : (v + 1) % messages.length));
    }, 6000);
    return () => clearInterval(id);
  }, []);
  return i < 0 ? null : (
    <div className={s.note}>
      <span key={i}>{messages[i]}</span>
      <button aria-label="Dismiss announcement" onClick={() => set(-1)}>
        <X size={14} />
      </button>
    </div>
  );
}
function Sections({ close }: { close?: () => void }) {
  return links.map(([label, id]) => (
    <a className={s.line} key={id} onClick={close} href={"/#" + id}>
      {label}
    </a>
  ));
}
function Departments({ close }: { close: () => void }) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-6">
        {["Women", "Men", "Kids", "Accessories"].map((label, i) => {
          const slug = label.toLowerCase();
          return (
            <Link
              className="group"
              key={slug}
              href={"/category/" + slug}
              onClick={close}
            >
              <div className="relative aspect-[5/4] overflow-hidden bg-[#eae6e1] lg:aspect-[3/2]">
                {i < 2 ? (
                  <Image
                    src={i ? "/hero/blue-hour.webp" : "/hero/dusk.webp"}
                    alt=""
                    fill
                    sizes="(max-width:1023px) 46vw,23vw"
                    className="object-cover motion-safe:transition-transform group-hover:scale-105"
                    style={{ objectPosition: i ? "27% center" : "78% center" }}
                  />
                ) : (
                  <div className="absolute left-1/2 top-1/2 h-full aspect-[4/5] -translate-1/2 overflow-hidden">
                    <div className="absolute h-[200%] w-[500%]">
                      <Image
                        src={"/catalog/" + slug + ".png"}
                        alt=""
                        fill
                        sizes="(max-width:1023px) 135vw, 60vw"
                      />
                    </div>
                  </div>
                )}
              </div>
              <span className="mt-2 block font-display text-2xl group-hover:underline">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
      <div className="mt-6 flex gap-8 text-sm">
        <Link
          className="underline underline-offset-4"
          href="/shop"
          onClick={close}
        >
          Shop all
        </Link>
        <Link
          href="/#story"
          className="underline underline-offset-4"
          onClick={close}
        >
          Our story
        </Link>
      </div>
    </>
  );
}
function ShopMenu({ mobile = false }: { mobile?: boolean }) {
  const [show, set] = useState(false);
  const close = () => set(false);
  return (
    <Dialog.Root open={show} onOpenChange={set}>
      <Dialog.Trigger
        className={mobile ? s.icon : s.line}
        aria-label={mobile ? "Menu" : "Shop"}
      >
        {mobile ? <Menu /> : "Shop"}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-30 bg-black/30" />
        <Dialog.Content
          aria-describedby={undefined}
          className={mobile ? s.mobile : s.mega}
        >
          <div className="mb-5 flex items-center justify-between">
            <Dialog.Title className="font-display text-3xl">
              Shop Fabrique
            </Dialog.Title>
            <Dialog.Close className={s.icon} aria-label="Close menu">
              <X />
            </Dialog.Close>
          </div>
          <nav aria-label={mobile ? "Main" : "Departments"}>
            <Departments close={close} />
            {mobile && (
              <div className="mt-6 flex flex-col items-start border-t pt-4">
                <Sections close={close} />
              </div>
            )}
          </nav>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function InlineSearch() {
  const [expanded, expand] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  return (
    <div
      className={s.search}
      ref={root}
      data-expanded={expanded}
      onFocus={() => expand(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) expand(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          (document.activeElement as HTMLElement)?.blur();
          expand(false);
        }
      }}
    >
      <button
        aria-label="Search"
        type="button"
        onClick={() => {
          expand(true);
          root.current?.querySelector("input")?.focus();
        }}
      >
        <Search size={18} />
      </button>
      <Suggestions
        inline
        expanded={expanded}
        dismiss={() => {
          expand(false);
          root.current?.querySelector("input")?.blur();
        }}
      />
    </div>
  );
}

export function Header({ name }: { name: string }) {
  const home = useSelectedLayoutSegment() === null;
  const { resolvedTheme, setTheme } = useTheme();
  const { open, quantities, saved, panel } = useShopping();
  const count = Object.values(quantities).reduce((n, x) => n + x, 0);
  const [scroll, set] = useState("top");
  useEffect(() => {
    if (!home) return;
    // Reload and history restoration can scroll several times after hydration.
    let interacted = false;
    const input = new AbortController();
    function enableHiding() {
      interacted = true;
      input.abort();
    }
    for (const type of ["wheel", "pointerdown", "touchstart", "keydown"]) {
      window.addEventListener(type, enableHiding, {
        passive: true,
        signal: input.signal,
      });
    }
    let last = Math.max(0, window.scrollY);
    function update() {
      const y = Math.max(window.scrollY, 0);
      if (y > 4 && Math.abs(y - last) < 5) return;
      set(
        y <= 4 ? "top" : interacted && y > last && y > 120 ? "away" : "solid",
      );
      last = y;
    }
    const initial = requestAnimationFrame(() => {
      last = Math.max(0, window.scrollY);
      set(last <= 4 ? "top" : "solid");
    });
    window.addEventListener("scroll", update, { passive: true });
    return () => {
      input.abort();
      cancelAnimationFrame(initial);
      window.removeEventListener("scroll", update);
    };
  }, [home]);
  return (
    <>
      <div id="top" />
      <header
        className={s.header}
        data-home={home}
        data-scroll={home ? scroll : "solid"}
        data-panel={!!panel}
      >
        {home && <Announcement />}
        <div className={s.row}>
          <nav aria-label="Main" className={s.desktop}>
            <ShopMenu />
            <Sections />
          </nav>
          <div className={s.small}>
            <ShopMenu mobile />
            <button
              className={s.icon}
              aria-label="Search"
              onClick={() => open("search")}
            >
              <Search />
            </button>
            <button
              className={s.icon}
              aria-label="Toggle dark mode"
              onClick={() =>
                setTheme(resolvedTheme === "dark" ? "light" : "dark")
              }
            >
              <Moon className="dark:hidden" />
              <Sun className="hidden dark:block" />
            </button>
          </div>
          <Link href="/" className={s.logo}>
            {name}
          </Link>
          <div className={s.tools}>
            <div className={s.desktop}>
              <InlineSearch />
              <button
                className={s.icon}
                aria-label="Toggle dark mode"
                onClick={() =>
                  setTheme(resolvedTheme === "dark" ? "light" : "dark")
                }
              >
                <Moon className="dark:hidden" />
                <Sun className="hidden dark:block" />
              </button>
            </div>
            <button
              className={s.icon}
              aria-label="Wishlist"
              onClick={() => open("saved")}
            >
              <Heart fill={saved.length ? "currentColor" : "none"} />
            </button>
            <Link
              className={s.icon}
              aria-label="Account"
              href="/account"
              prefetch={false}
            >
              <UserRound />
            </Link>
            <button
              className={s.icon}
              aria-label={
                count
                  ? "Cart, " + count + (count === 1 ? " item" : " items")
                  : "Cart, empty"
              }
              onClick={() => open("cart")}
            >
              <ShoppingBag />
              {count > 0 && (
                <span key={count} className={s.badge}>
                  {count}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>
      {!home && <CookiePreferences />}
    </>
  );
}
