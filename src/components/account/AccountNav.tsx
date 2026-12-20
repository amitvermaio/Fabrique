"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { UserRound, Package, MapPin, Heart, Star, Bell } from "lucide-react";
const links = [
  ["", "Profile", UserRound],
  ["/orders", "Orders", Package],
  ["/addresses", "Addresses", MapPin],
  ["/wishlist", "Wishlist", Heart],
  ["/reviews", "Reviews", Star],
  ["/notifications", "Notifications", Bell],
] as const;
export function AccountNav() {
  const path = usePathname();
  return (
    <nav
      aria-label="Account sections"
      className="grid grid-cols-2 content-start gap-1 text-sm sm:grid-cols-3 lg:grid-cols-1"
    >
      {links.map(([suffix, title, Icon]) => (
        <Link
          href={"/account" + suffix}
          key={title}
          aria-current={
            path === "/account" + suffix ||
            (suffix && path.startsWith("/account" + suffix + "/"))
              ? "page"
              : undefined
          }
          className="flex min-h-12 items-center gap-2 px-2 hover:bg-muted aria-current:bg-foreground aria-current:text-background sm:px-4"
        >
          <Icon size={17} />
          {title}
        </Link>
      ))}
    </nav>
  );
}
