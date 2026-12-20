"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { manageSession } from "@/server/actions/order";
import { useShopping } from "@/store/shopping";

export function OrderStatus({
  id,
  pending,
  controls,
}: {
  id: string;
  pending: boolean;
  controls: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, set] = useState("");
  useEffect(() => {
    if (!pending) {
      void useShopping.getState().send({ type: "refresh" });
      return;
    }
    let checks = 0;
    const timer = setInterval(() => {
      if (!document.hidden) router.refresh();
      if (++checks >= 15) clearInterval(timer);
    }, 4000);
    return () => clearInterval(timer);
  }, [pending, router]);
  async function change(action: "resume" | "expire") {
    setBusy(true);
    try {
      const result = await manageSession({ id, action });
      if (!result.ok) set(result.error);
      else if (result.data) window.location.assign(result.data);
      else {
        set("Cancellation requested. Waiting for Stripe confirmation.");
        router.refresh();
      }
    } catch {
      set("Please refresh and try again.");
    } finally {
      setBusy(false);
    }
  }
  if (!pending) return null;
  return (
    <div className="space-y-4">
      {controls && (
        <div className="flex flex-wrap gap-3">
          <Button disabled={busy} onClick={() => change("resume")}>
            Resume payment
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => change("expire")}
          >
            Cancel checkout
          </Button>
        </div>
      )}
      <p role="status">{message}</p>
      <button className="underline" onClick={() => router.refresh()}>
        Refresh payment status
      </button>
    </div>
  );
}
