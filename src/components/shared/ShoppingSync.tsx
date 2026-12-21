"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { useShopping, resetShopping } from "@/store/shopping";

export function ShoppingSync() {
  const path = usePathname();
  useEffect(() => {
    if (path === "/login" && useShopping.getState().viewer) resetShopping();
    const sync = () => void useShopping.getState().send({ type: "refresh" });
    const changed = (event: StorageEvent) => {
      if (event.key === "fabrique-shopping-v1") sync();
    };
    const focus = () => {
      if (!document.hidden) sync();
    };
    let active = true;
    let unsubscribe: (() => void) | undefined;
    async function listen() {
      const browserModule = await import("@/lib/supabase/browser").catch(
        () => null,
      );
      if (!browserModule) return;
      const { browserClient } = browserModule;
      if (!active) return;
      const {
        data: { subscription },
      } = browserClient().auth.onAuthStateChange((event, session) => {
        if (
          event === "SIGNED_OUT" ||
          (event === "SIGNED_IN" &&
            session?.user.id !== useShopping.getState().viewer)
        ) {
          resetShopping();
          sync();
        }
      });
      unsubscribe = () => subscription.unsubscribe();
    }
    const signed = document.cookie
      .split(";")
      .some((c) => c.trim().startsWith("sb-"));
    if (signed) void listen();
    const listenOnFocus = () => {
      if (
        !unsubscribe &&
        document.cookie.split(";").some((c) => c.trim().startsWith("sb-"))
      )
        void listen();
    };
    window.addEventListener("focus", listenOnFocus);
    let empty = false;
    try {
      empty = !localStorage.getItem("fabrique-shopping-v1");
    } catch {}
    if (
      empty &&
      !signed &&
      !useShopping.getState().viewer &&
      !useShopping.getState().ready
    )
      useShopping.setState({ ready: true });
    else sync();
    window.addEventListener("storage", changed);
    document.addEventListener("visibilitychange", focus);
    return () => {
      active = false;
      unsubscribe?.();
      window.removeEventListener("focus", listenOnFocus);
      window.removeEventListener("storage", changed);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [path]);
  return null;
}
