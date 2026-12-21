"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useDiscovery } from "@/store/discovery";
import { Button } from "@/components/ui/button";
export function CookiePreferences() {
  const { init, loaded, consent, choose } = useDiscovery();
  const [open, set] = useState(false);
  useEffect(() => {
    init();
    const show = () => set(true);
    window.addEventListener("cookie-options", show);
    return () => window.removeEventListener("cookie-options", show);
  }, [init]);
  function save(ok: boolean) {
    choose(ok);
    set(false);
  }
  return (
    <>
      {(!loaded || !consent || open) && (
        <aside
          aria-label="Cookie preferences"
          className={
            (open
              ? "fixed inset-x-3 bottom-3 z-30 rounded-lg shadow-lg "
              : "history-prompt ") +
            "mx-auto max-w-4xl border bg-background p-3 text-sm sm:flex sm:items-center sm:gap-4"
          }
        >
          <p className="mb-3 sm:mb-0">
            We use cookies for sign-in and checkout. Allow browsing history on
            this device for recently viewed pieces and recommendations?{" "}
            <Link prefetch={false} className="underline" href="/privacy">
              Privacy
            </Link>
          </p>
          <div className="flex shrink-0 gap-2">
            <Button variant="outline" onClick={() => save(false)}>
              Essentials only
            </Button>
            <Button onClick={() => save(true)}>Allow history</Button>
          </div>
        </aside>
      )}
    </>
  );
}
export function CookieSettings() {
  return (
    <button
      type="button"
      className="underline"
      onClick={() => window.dispatchEvent(new Event("cookie-options"))}
    >
      Cookie settings
    </button>
  );
}
