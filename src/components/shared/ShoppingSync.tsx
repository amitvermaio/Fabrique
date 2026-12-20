"use client";
import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { browserClient } from "@/lib/supabase/browser";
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
    sync();
    window.addEventListener("storage", changed);
    document.addEventListener("visibilitychange", focus);
    return () => {
      subscription.unsubscribe();
      window.removeEventListener("storage", changed);
      document.removeEventListener("visibilitychange", focus);
    };
  }, [path]);
  return null;
}
