"use client";
import { CompareToggle } from "./CompareToggle";
import { urgency } from "@/lib/discovery";
import { useState, type PointerEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { Eye, Heart, Star, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { money, type Product, type Variant } from "@/lib/catalog";
import { useShopping } from "@/store/shopping";

export function ProductPhoto({
  product,
  lead = false,
}: {
  product: Product;
  lead?: boolean;
}) {
  const [attempt, setAttempt] = useState(0);
  if (product.demoPhoto && attempt === 0) {
    const { sheet, index } = product.demoPhoto;
    return (
      <span className="absolute inset-0 grid place-items-center overflow-hidden bg-[#eae6e1] [container-type:size]">
        <span className="relative block aspect-[4/5] w-[min(100cqw,80cqh)] overflow-hidden">
          <span
            className="absolute h-[200%] w-[500%]"
            style={{
              left: -(index % 5) * 100 + "%",
              top: index >= 5 ? "-100%" : "0%",
            }}
          >
            <Image
              src={sheet}
              fill
              sizes="(max-width: 767px) 650px, 1100px"
              preload={lead}
              fetchPriority={lead ? "high" : undefined}
              alt={product.name}
              onError={() => setAttempt(1)}
            />
          </span>
        </span>
      </span>
    );
  }
  const photo = product.image ? new URL(product.image) : null;
  if (photo && attempt === 1) {
    photo.searchParams.set("w", "480");
    photo.searchParams.set("q", "70");
  }
  return !photo || attempt >= 2 ? (
    <span className="absolute inset-0 grid place-items-center bg-muted font-display text-lg">
      Image unavailable
    </span>
  ) : (
    <Image
      key={attempt}
      preload={lead}
      fetchPriority={lead ? "high" : undefined}
      src={photo.href}
      alt={product.name}
      fill
      sizes="(max-width: 768px) 50vw, 30vw"
      className="object-cover"
      onError={() => setAttempt(attempt + 1)}
    />
  );
}
function Price({ variant: v }: { variant: Variant }) {
  return (
    <span className="flex flex-wrap gap-x-2 text-sm font-medium tabular-nums">
      {money(v.price, v.currency)}
      {v.compare_at_price && (
        <s className="text-muted-foreground">
          {money(v.compare_at_price, v.currency)}
        </s>
      )}
    </span>
  );
}
function Favorite({ product: p }: { product: Product }) {
  const saved = useShopping((s) => s.saved.includes(p.id));
  const toggle = useShopping((s) => s.toggle);
  return (
    <button
      aria-pressed={saved}
      aria-label={`Save ${p.name} to wishlist`}
      onClick={() => void toggle(p.id)}
      className="absolute top-2 right-2 grid size-11 place-items-center rounded-full bg-background/95 text-foreground hover:bg-foreground hover:text-background"
    >
      <Heart size={19} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}
function Details({
  product: p,
  close,
}: {
  product: Product;
  close: () => void;
}) {
  const [variant, select] = useState(p.variants[0]);
  const count = useShopping((s) => s.quantities[variant.id] ?? 0);
  const send = useShopping((s) => s.send);
  const busy = useShopping((s) => s.busy);
  const limit = count >= Math.min(99, variant.stock);
  return (
    <Dialog.Portal>
      <Dialog.Overlay className="fixed inset-0 z-40 bg-black/50" />
      <Dialog.Content className="fixed top-1/2 left-1/2 z-50 grid max-h-[92dvh] w-[min(93vw,52rem)] -translate-1/2 overflow-auto bg-background shadow-xl sm:grid-cols-2">
        <div className="relative min-h-52 bg-muted sm:min-h-[30rem]">
          <ProductPhoto product={p} />
        </div>
        <div className="flex flex-col justify-center gap-5 p-6 sm:px-9 sm:py-14">
          <Dialog.Title className="font-display text-4xl">
            {p.name}
          </Dialog.Title>
          <Price variant={variant} />
          <Dialog.Description className="text-sm leading-6 text-muted-foreground">
            {p.description}
          </Dialog.Description>
          <fieldset>
            <legend className="mb-3 text-sm">Size &amp; colour</legend>
            <div className="flex flex-wrap gap-2">
              {p.variants.map((v) => (
                <button
                  key={v.id}
                  disabled={!v.stock}
                  aria-pressed={v.id === variant.id}
                  className="min-h-11 border border-input hover:enabled:border-foreground px-3 text-sm aria-pressed:bg-foreground aria-pressed:text-background disabled:line-through"
                  onClick={() => select(v)}
                >
                  {v.size} · {v.color}
                </button>
              ))}
            </div>
          </fieldset>
          <Button
            disabled={limit || busy}
            onClick={async () => {
              if (!(await send({ type: "add", id: variant.id }))) return;
              close();
              toast("Added to cart");
            }}
          >
            {!variant.stock
              ? "Sold out"
              : limit
                ? "Cart limit reached"
                : "Add to cart"}
          </Button>
        </div>
        <Dialog.Close asChild>
          <Button
            className="absolute top-2 right-2 bg-background"
            size="icon"
            variant="ghost"
            aria-label="Close quick view"
          >
            <X />
          </Button>
        </Dialog.Close>
      </Dialog.Content>
    </Dialog.Portal>
  );
}
function tilt(event: PointerEvent<HTMLDivElement>) {
  if (
    event.pointerType !== "mouse" ||
    matchMedia("(prefers-reduced-motion: reduce)").matches
  )
    return;
  const el = event.currentTarget,
    box = el.getBoundingClientRect();
  const x = (event.clientX - box.left) / box.width - 0.5,
    y = (event.clientY - box.top) / box.height - 0.5;
  el.style.transform = `perspective(900px) rotateX(${-y * 6}deg) rotateY(${x * 6}deg)`;
}
export function ProductCard({
  product: p,
  lead = false,
}: {
  product: Product;
  lead?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const v = p.variants[0];
  return (
    <article className="flex min-w-0 flex-col">
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <div
          onPointerMove={tilt}
          onPointerLeave={(e) =>
            e.currentTarget.style.removeProperty("transform")
          }
          className="group relative aspect-[4/5] w-full shrink-0 bg-muted motion-safe:transition-transform motion-safe:duration-200"
        >
          <Link
            href={"/product/" + p.slug}
            prefetch={false}
            className="absolute inset-0"
            aria-label={p.name}
            onClick={() => useShopping.getState().open(null)}
          >
            <ProductPhoto product={p} lead={lead} />
          </Link>
          <Dialog.Trigger
            aria-label={`Quick view ${p.name}`}
            className="absolute right-2 bottom-2 flex size-11 items-center justify-center gap-2 rounded-full bg-background text-sm text-foreground hover:bg-foreground hover:text-background motion-safe:transition-opacity lg:inset-x-3 lg:bottom-3 lg:w-auto lg:rounded-sm lg:opacity-0 lg:group-hover:opacity-100 lg:group-focus-within:opacity-100"
          >
            <Eye size={17} />
            <span className="hidden lg:inline">Quick view</span>
          </Dialog.Trigger>
          {(!v.stock || v.compare_at_price) && (
            <span className="pointer-events-none absolute top-3 left-2 bg-ink px-2 py-1 text-xs text-white">
              {v.stock ? "Sale" : "Sold out"}
            </span>
          )}
          <Favorite product={p} />
        </div>
        {open && <Details product={p} close={() => setOpen(false)} />}
      </Dialog.Root>
      <div className="mt-3 mb-1 flex grow flex-wrap content-start items-center justify-between gap-1">
        <h3 className="text-sm font-medium wrap-anywhere hover:underline underline-offset-4 sm:text-base">
          <Link
            prefetch={false}
            href={"/product/" + p.slug}
            onClick={() => useShopping.getState().open(null)}
          >
            {p.name}
          </Link>
        </h3>
        {p.rating !== null && (
          <span
            className="inline-flex items-center gap-1 text-xs"
            role="img"
            aria-label={
              p.rating.toFixed(1) +
              " out of 5 from " +
              p.reviewCount +
              " reviews"
            }
          >
            <Star size={13} fill="currentColor" />
            {p.rating.toFixed(1)} ({p.reviewCount})
          </span>
        )}
      </div>
      <p className="mb-1 text-sm text-muted-foreground">{v.color}</p>
      <Price variant={v} />
      <small className="text-accent">
        {urgency(p.variants.reduce((n, r) => n + r.stock, 0))}
      </small>
      <CompareToggle id={p.id} name={p.name} />
    </article>
  );
}
