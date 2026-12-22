"use client";
import Link from "next/link";
import { useId, useState } from "react";
import { Minus, Plus, Check, Truck } from "lucide-react";
import { toast } from "sonner";
import { useShopping } from "@/store/shopping";
import { money, type Product } from "@/lib/catalog";
import { Button } from "@/components/ui/button";
import { ProductCard } from "./ProductCard";
import { ProductPhoto } from "./CatalogImage";

type Props = { products: Product[]; drawer?: boolean };
const link = "inline-block py-2 text-sm underline underline-offset-4";
function close() {
  useShopping.getState().open(null);
}
function Status() {
  const { ready, error, send, notice } = useShopping();
  if (error)
    return (
      <div role="alert" className="mb-4 bg-muted p-4">
        {error}{" "}
        <button className={link} onClick={() => send({ type: "refresh" })}>
          Retry
        </button>
      </div>
    );
  if (!ready)
    return (
      <div
        role="status"
        className="flex items-center gap-5 py-6 motion-safe:animate-pulse"
      >
        <div
          aria-hidden="true"
          className="aspect-[4/5] w-1/4 max-w-32 bg-muted"
        />
        <div className="grow space-y-3">
          <span className="text-sm text-muted-foreground">
            Loading your pieces…
          </span>
          <div className="h-4 w-2/3 bg-muted" />
          <div className="h-4 w-1/3 bg-muted" />
        </div>
      </div>
    );
  return notice ? (
    <p role="status" className="mb-4 bg-muted p-3 text-sm">
      {notice}
    </p>
  ) : null;
}
function Empty({ wishlist = false }: { wishlist?: boolean }) {
  return (
    <div className="py-8 text-center">
      <p className="mb-2 text-lg font-medium">
        {wishlist ? "Your wishlist is empty." : "Your cart is empty."}
      </p>
      <p className="mx-auto mb-6 max-w-xs text-sm leading-6 text-muted-foreground">
        {wishlist
          ? "Select the heart on a piece to save it here for later."
          : "Choose a size and colour on a piece you like, then add it to your cart."}
      </p>
      <Button asChild>
        <Link href="/shop" onClick={close}>
          Explore the collection
        </Link>
      </Button>
    </div>
  );
}
function Lines({ products, later = false }: Props & { later?: boolean }) {
  const s = useShopping();
  return (
    <ul className="divide-y">
      {Object.entries(later ? s.later : s.quantities).map(
        ([id, count], index) => {
          const p = products.find((item) =>
            item.variants.some((v) => v.id === id),
          );
          const v = p?.variants.find((item) => item.id === id);
          const remove = (
            <button
              className={link}
              disabled={s.busy}
              onClick={() => s.send({ type: later ? "forget" : "remove", id })}
            >
              Remove
            </button>
          );
          if (!p || !v) return <li key={id}>Item unavailable {remove}</li>;
          const available = Math.min(99, s.stock[id] ?? v.stock);
          return (
            <li className="flex items-start gap-4 py-6" key={id}>
              <Link
                href={"/product/" + p.slug}
                onClick={close}
                className="relative aspect-[4/5] w-1/4 max-w-32 shrink-0"
              >
                <ProductPhoto product={p} />
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap justify-between gap-1 font-medium">
                  <Link href={"/product/" + p.slug} onClick={close}>
                    {p.name}
                  </Link>
                  {!later && s.quote && (
                    <span>
                      {money(s.quote.lineTotals[index], s.quote.currency)}
                    </span>
                  )}
                </div>
                <p className="my-2 text-sm text-muted-foreground">
                  {v.size} · {v.color}
                  {later ? " · Qty " + count : ""}
                </p>
                {!later && (
                  <div className="inline-flex items-center border border-input text-sm">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={s.busy || count <= 1}
                      aria-label={"Decrease " + p.name}
                      onClick={() => s.send({ type: "decrease", id })}
                    >
                      <Minus />
                    </Button>
                    <span className="min-w-6 text-center">{count}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label={"Increase " + p.name}
                      disabled={s.busy || count >= available}
                      onClick={() => s.send({ type: "increase", id })}
                    >
                      <Plus />
                    </Button>
                  </div>
                )}
                <div className="mt-2 flex flex-wrap gap-x-5">
                  <button
                    className={link}
                    disabled={s.busy || !available}
                    onClick={() =>
                      s.send({ type: later ? "restore" : "later", id })
                    }
                  >
                    {later
                      ? available
                        ? "Move to cart"
                        : "Sold out"
                      : "Save for later"}
                  </button>
                  {remove}
                </div>
              </div>
            </li>
          );
        },
      )}
    </ul>
  );
}

function Summary() {
  const group = useId();
  const [selection, select] = useState<string | null>(null);
  const {
    rates,
    send,
    quote: q,
    method,
    busy,
    code,
    viewer,
    error,
  } = useShopping();
  if (!q) return <p>Delivery is unavailable. Please try again later.</p>;
  const format = (n: number) => money(n, q.currency);
  return (
    <section
      aria-label="Order summary"
      className="space-y-5 bg-muted/60 p-5 text-sm sm:p-7"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-display text-3xl">Order summary</h2>
        <span role="status">{busy ? "Updating…" : ""}</span>
      </div>
      {q.remaining !== null && (
        <div role="status">
          <p className="mb-3 flex items-center gap-2">
            <Truck size={18} />
            {q.remaining
              ? "Add " +
                format(q.remaining) +
                " more for free standard shipping"
              : "You qualify for free standard shipping"}
          </p>
          <progress
            className="block h-1.5 w-full accent-foreground"
            aria-label="Free standard shipping"
            max={q.threshold || 1}
            value={q.remaining ? q.threshold! - q.remaining : q.threshold || 1}
          />
        </div>
      )}
      <fieldset disabled={busy}>
        <legend className="mb-2 font-medium">Delivery</legend>
        {rates.map((rate) => (
          <label className="flex min-h-10 items-center gap-3" key={rate.code}>
            <input
              type="radio"
              name={group}
              checked={rate.code === (selection ?? method)}
              className="accent-foreground"
              onChange={async () => {
                select(rate.code);
                await send({
                  type: "shipping",
                  method: rate.code === "express" ? "express" : "standard",
                });
                select(null);
              }}
            />
            {rate.name}
            <span className="ml-auto">
              {rate.price === 0 ? "Free" : format(rate.price)}
            </span>
          </label>
        ))}
      </fieldset>
      {code ? (
        <div className="flex items-center justify-between border-y py-2">
          <span className="flex items-center gap-2">
            <Check size={16} />
            {code}
          </span>
          <button
            disabled={busy}
            className={link}
            onClick={() => send({ type: "coupon", code: null })}
          >
            Remove coupon
          </button>
        </div>
      ) : (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            if (
              await send({
                type: "coupon",
                code: String(new FormData(form).get("code")),
              })
            ) {
              form.reset();
              toast.success("Coupon applied");
            }
          }}
          className="flex border border-input bg-background"
        >
          <input
            name="code"
            className="min-w-0 flex-1 px-3 uppercase placeholder:normal-case"
            required
            minLength={3}
            maxLength={40}
            placeholder="Coupon code"
            aria-label="Coupon code"
          />
          <Button disabled={busy} variant="ghost">
            Apply
          </Button>
        </form>
      )}
      {code && !viewer && (
        <p>Customer usage limits are confirmed at sign-in or checkout.</p>
      )}
      <dl className="space-y-3 border-t pt-5">
        {(
          [
            ["Subtotal", q.subtotal],
            ["Discount", q.discount ? -q.discount : 0],
            ["Shipping", q.shipping],
            ["Included tax", q.includedTax],
            ["Estimated total", q.total],
          ] as const
        ).map(([label, value]) => (
          <div
            key={label}
            className="flex justify-between gap-3 last:border-t last:pt-5 last:text-lg last:font-medium"
          >
            <dt>{label}</dt>
            <dd>{format(value)}</dd>
          </div>
        ))}
      </dl>
      {error && <p role="alert">{error}</p>}
      <Button className="w-full" asChild>
        <Link href="/checkout" onClick={close}>
          Checkout
        </Link>
      </Button>
    </section>
  );
}

export function Cart({ products, drawer }: Props) {
  const { ready, quantities, later } = useShopping();
  const hasItems = !!Object.keys(quantities).length;
  return (
    <>
      <Status />
      {ready && (
        <>
          <div
            className={
              !drawer && hasItems
                ? "grid items-start gap-8 lg:grid-cols-[1fr_24rem] lg:gap-16"
                : ""
            }
          >
            {hasItems ? (
              <>
                <Lines products={products} />
                <Summary />
              </>
            ) : (
              <Empty />
            )}
          </div>
          {drawer && (
            <Button className="my-5 w-full" asChild>
              <Link href="/cart" onClick={close}>
                View full cart
              </Link>
            </Button>
          )}
          {!!Object.keys(later).length && (
            <section className="mt-10 border-t pt-6">
              <h2 className="font-display text-3xl">Saved for later</h2>
              <Lines products={products} later />
            </section>
          )}
          <Link href="/wishlist" onClick={close} className={link}>
            View wishlist
          </Link>
        </>
      )}
    </>
  );
}
function Choice({ p }: { p: Product }) {
  const { send, busy } = useShopping();
  const [id, set] = useState(p.variants.find((v) => v.stock)?.id ?? "");
  return (
    <div className="mt-4 grid gap-2">
      <select
        aria-label={"Size and colour for " + p.name}
        value={id}
        onChange={(e) => set(e.target.value)}
        className="h-11 w-full min-w-0 border bg-background px-2 text-sm"
      >
        {!id && <option value="">Sold out</option>}
        {p.variants.map((v) => (
          <option key={v.id} disabled={!v.stock} value={v.id}>
            {v.size} · {v.color}
          </option>
        ))}
      </select>
      <Button
        disabled={!id || busy}
        className="px-1"
        onClick={async () => {
          if (await send({ type: "move", id, product: p.id }))
            toast.success("Moved to cart");
        }}
      >
        Move to cart
      </Button>
    </div>
  );
}
export function Wishlist({ products, drawer }: Props) {
  const { saved, ready } = useShopping();
  const items = saved.flatMap((id) => products.find((p) => p.id === id) ?? []);
  return (
    <>
      <Status />
      {ready && (
        <>
          {drawer && (
            <Link className={link + " mb-4"} href="/wishlist" onClick={close}>
              View full wishlist
            </Link>
          )}
          {items.length ? (
            <div
              className={
                "grid grid-cols-2 gap-x-4 gap-y-10 " +
                (drawer ? "" : "lg:grid-cols-4 lg:gap-x-6")
              }
            >
              {items.map((p) => (
                <div
                  key={p.id}
                  className="flex min-w-0 flex-col [&>article]:grow"
                >
                  <ProductCard product={p} />
                  <Choice p={p} />
                </div>
              ))}
            </div>
          ) : (
            <Empty wishlist />
          )}
          <Link href="/cart" onClick={close} className={link + " mt-5"}>
            View cart
          </Link>
        </>
      )}
    </>
  );
}
