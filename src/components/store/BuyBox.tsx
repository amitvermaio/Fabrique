"use client";
import { useEffect, useState, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import { Heart, Truck } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useShopping } from "@/store/shopping";
import { money, type Product, type Variant } from "@/lib/catalog";

import { CompareToggle } from "./CompareToggle";
import { urgency } from "@/lib/discovery";
import { deliveryDate, deliveryWindow } from "@/lib/delivery";
import { Modal } from "./Modal";
import { StockAlert } from "./StockAlert";

function Delivery({ days }: { days: [number, number] }) {
  const [message, set] = useState("");
  return (
    <form
      className="border-y py-5 text-sm"
      onSubmit={async (e) => {
        e.preventDefault();
        const value = new FormData(e.currentTarget).get("pin");
        const schema = await import("@/schemas/catalog").catch(() => null);
        if (!schema) return set("Delivery check unavailable. Retry shortly.");
        const pin = schema.pinSchema.safeParse(value);
        if (!pin.success) return set(pin.error.issues[0].message);
        const [min, max] = deliveryWindow(pin.data, ...days);
        set(
          "Estimated delivery " +
            deliveryDate(min, max, new Date()) +
            " · " +
            min +
            "–" +
            max +
            " business days",
        );
      }}
    >
      <label className="flex items-center gap-2" htmlFor="pin">
        <Truck size={18} />
        Delivery estimate
      </label>
      <div className="mt-3 flex border border-input">
        <input
          className="h-11 min-w-0 flex-1 px-3"
          id="pin"
          name="pin"
          placeholder="Enter PIN code"
          inputMode="numeric"
          maxLength={6}
          onChange={() => set("")}
        />
        <button className="px-4 underline">Check</button>
      </div>
      <p role="status" className="mt-2">
        {message}
      </p>
    </form>
  );
}

export function BuyBox({
  product: p,
  days,
}: {
  product: Product;
  days?: [number, number];
}) {
  const router = useRouter();
  const [variants, setVariants] = useState(p.variants);
  const [selected, select] = useState(p.variants[0].id);
  const [busy, setBusy] = useState(false);
  const [offline, setOffline] = useState(false);
  const request = useRef(0);
  const refresh = useCallback(async () => {
    const n = ++request.current;
    try {
      const response = await fetch("/api/stock/" + p.id, {
        cache: "no-store",
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw Error();
      const rows: Variant[] = await response.json();
      if (n === request.current) {
        setVariants((previous) =>
          previous.map(
            (v) => rows.find((r) => r.id === v.id) ?? { ...v, stock: 0 },
          ),
        );
        setOffline(false);
      }
      return rows;
    } catch {
      if (n === request.current) setOffline(true);
    }
  }, [p.id]);
  useEffect(() => {
    if (busy) return;
    function check() {
      if (!document.hidden) void refresh();
    }
    check();
    const timer = setInterval(check, 30000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, [busy, refresh]);
  const saved = useShopping((s) => s.saved.includes(p.id));
  const v = variants.find((row) => row.id === selected)!;
  async function buy(direct: boolean) {
    setBusy(true);
    try {
      const rows = await refresh();
      if (!rows) return toast.error("Could not check stock. Please retry.");
      const latest = rows.find((row) => row.id === selected);
      if (!latest?.stock) return toast.error("This size has sold out");
      if (latest.price !== v.price || latest.currency !== v.currency)
        return toast("Price changed. Please review it before continuing.");
      if (direct) return router.push("/checkout?variant=" + selected);
      const cart = useShopping.getState();
      if (await cart.send({ type: "add", id: selected })) cart.open("cart");
    } finally {
      setBusy(false);
    }
  }
  const option =
    "min-h-11 min-w-12 border border-input hover:enabled:border-foreground enabled:aria-[pressed=false]:hover:bg-muted px-4 text-sm aria-pressed:bg-foreground aria-pressed:text-background disabled:line-through";
  return (
    <div className="space-y-6">
      <div className="flex items-baseline gap-3 text-xl">
        {money(v.price, v.currency)}
        {v.compare_at_price && (
          <s className="text-base text-muted-foreground">
            {money(v.compare_at_price, v.currency)}
          </s>
        )}
      </div>
      <CompareToggle name={p.name} id={p.id} />
      <p className="leading-7 text-muted-foreground">{p.description}</p>
      <fieldset disabled={busy}>
        <legend className="mb-3 text-sm font-medium">Colour</legend>
        <div className="flex flex-wrap gap-2">
          {[...new Set(variants.map((r) => r.color))].map((color) => {
            const choices = variants.filter((r) => r.color === color);
            return (
              <button
                className={option}
                key={color}
                aria-pressed={v.color === color}
                onClick={() =>
                  select(
                    (
                      choices.find((r) => r.size === v.size && r.stock) ||
                      choices.find((r) => r.stock) ||
                      choices[0]
                    ).id,
                  )
                }
              >
                {color}
              </button>
            );
          })}
        </div>
      </fieldset>
      <div>
        <div className="mb-3 flex justify-between text-sm">
          <span>Size</span>
          <Modal
            title="Size guide"
            trigger={
              <button className="underline underline-offset-4">
                Size guide
              </button>
            }
          >
            {p.category?.slug === "kids" ? (
              <p>
                Y indicates age in years. Choose the larger size for room to
                grow.
              </p>
            ) : p.category?.slug === "accessories" ? (
              <p>
                One size. Check the product details for the closure and fit.
              </p>
            ) : (
              <>
                <p>
                  Approximate body measurements in cm. Measure around the
                  fullest part of the chest and the natural waist.
                </p>
                <table className="mt-5 w-full text-left">
                  <thead>
                    <tr>
                      <th>Size</th>
                      <th>Chest</th>
                      <th>Waist</th>
                    </tr>
                  </thead>
                  <tbody>
                    {["XS", "S", "M", "L", "XL", "XXL"].map((s, i) => {
                      const base =
                        (p.category?.slug === "women" ? 78 : 84) + 6 * i;
                      return (
                        <tr className="border-t" key={s}>
                          <th className="py-2">{s}</th>
                          <td>
                            {base}–{base + 6}
                          </td>
                          <td>
                            {base - 14}–{base - 8}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </>
            )}
          </Modal>
        </div>
        <fieldset
          aria-label="Size"
          disabled={busy}
          className="flex flex-wrap gap-2"
        >
          {variants
            .filter((r) => r.color === v.color)
            .map((r) => (
              <button
                key={r.id}
                className={option}
                aria-pressed={selected === r.id}
                title={!r.stock ? "Sold out · get notified" : undefined}
                aria-label={r.stock ? r.size : r.size + " · sold out"}
                onClick={() => select(r.id)}
              >
                {r.size}
              </button>
            ))}
        </fieldset>
        <p role="status" className="mt-3 text-sm">
          {offline ? (
            "Live stock unavailable"
          ) : v.stock ? (
            urgency(v.stock) ? (
              <strong className="rounded bg-accent px-3 py-1 text-accent-foreground">
                {urgency(v.stock)}
              </strong>
            ) : (
              v.stock + " in stock"
            )
          ) : (
            "Sold out"
          )}
        </p>
        {!v.stock && !offline && <StockAlert key={v.id} id={v.id} />}
      </div>
      <div className="grid grid-cols-[1fr_auto] gap-2">
        <Button
          className="h-13"
          disabled={busy || !v.stock}
          onClick={() => buy(false)}
        >
          Add to cart
        </Button>
        <Button
          variant="outline"
          className="size-13"
          aria-label="Save to wishlist"
          aria-pressed={saved}
          onClick={() => {
            void useShopping.getState().toggle(p.id);
          }}
        >
          <Heart fill={saved ? "currentColor" : "none"} />
        </Button>
        <Button
          variant="outline"
          className="col-span-full h-13"
          disabled={busy || !v.stock}
          onClick={() => buy(true)}
        >
          Buy now
        </Button>
      </div>
      {days ? <Delivery days={days} /> : <p>Delivery estimates unavailable</p>}
    </div>
  );
}
