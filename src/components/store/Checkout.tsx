"use client";
import { useEffect, useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { LockKeyhole } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { guestCartToken, useShopping } from "@/store/shopping";
import { couponCode } from "@/schemas/cart";
import {
  formSchema,
  type Selection,
  type ShippingForm,
} from "@/schemas/checkout";
import { beginCheckout, preview } from "@/server/actions/checkout";
import type { Profile, CheckoutQuote } from "@/server/queries/checkout";
import { money } from "@/lib/catalog";
import { ShippingFields, defaults } from "./ShippingFields";

type Props = { profile: Profile; variant?: string };
export function Checkout({ profile, variant }: Props) {
  const { ready, quantities, code, method, error } = useShopping();
  if (!variant && error)
    return (
      <section className="p-gutter" role="alert">
        <h1 className="editorial">Unable to refresh your bag</h1>
        <p>{error}</p>
        <Button
          onClick={() => void useShopping.getState().send({ type: "refresh" })}
        >
          Retry
        </Button>
      </section>
    );
  if (!variant && !ready)
    return (
      <p role="status" className="p-gutter">
        Loading your cart…
      </p>
    );
  if (!variant && !Object.keys(quantities).length)
    return (
      <section className="p-gutter text-center">
        <h1 className="editorial mb-5">Your cart is empty.</h1>
        <Link prefetch={false} href="/shop" className="underline">
          Shop all
        </Link>
      </section>
    );
  const initial: Selection = variant
    ? {
        direct: true,
        quantities: { [variant]: 1 },
        code: null,
        method: "standard",
      }
    : { direct: false, quantities, code, method };
  return (
    <Review key={JSON.stringify(initial)} profile={profile} initial={initial} />
  );
}
function Review({
  profile,
  initial,
}: {
  profile: Profile;
  initial: Selection;
}) {
  const form = useForm<ShippingForm>({
    resolver: zodResolver(formSchema),
    defaultValues: defaults(profile, profile.addresses[0]?.id),
  });
  const [selection, setSelection] = useState(initial);
  const [data, setData] = useState<CheckoutQuote | null>(null);
  const [busy, setBusy] = useState(true);
  const [message, setMessage] = useState("");
  const [input, setInput] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let active = true;
    preview(selection)
      .then((result) => {
        if (!active) return;
        if (!result.ok) {
          setData(null);
          setMessage(result.error);
        } else {
          setData(result.data);
          if (result.data.quote.couponError)
            setMessage(result.data.quote.couponError);
          else if (selection.code) setInput("");
        }
      })
      .catch(() => {
        if (active) {
          setData(null);
          setMessage("Unable to refresh checkout.");
        }
      })
      .finally(() => {
        if (active) setBusy(false);
      });
    return () => {
      active = false;
    };
  }, [selection, retry]);
  function change(next: Partial<Selection>) {
    setMessage("");
    setBusy(true);
    setSelection({ ...selection, ...next });
  }
  const pay = form.handleSubmit(async (values) => {
    if (busy || !data || data.quote.couponError) return;
    setMessage("");
    try {
      const result = await beginCheckout({
        selection,
        form: values,
        viewer: profile.viewer,
        token:
          profile.viewer || selection.direct ? null : await guestCartToken(),
      });
      if (result.ok) window.location.assign(result.data);
      else {
        setMessage(result.error);
        toast.error(result.error);
      }
    } catch {
      toast.error("Could not start payment. Please try again.");
      setMessage("Could not start payment. Please try again.");
    }
  });
  const q = data?.quote;
  const format = (v: number) => money(v, q?.currency ?? "INR");
  const locked = busy || form.formState.isSubmitting;
  return (
    <div className="mx-auto w-full max-w-6xl px-gutter py-12">
      <div className="mb-10 flex items-center justify-between gap-3">
        <h1 className="editorial">Checkout</h1>
        <Link prefetch={false} className="text-sm underline" href="/cart">
          View cart
        </Link>
      </div>
      <div className="grid items-start gap-10 lg:grid-cols-[1.2fr_1fr] lg:gap-16">
        <FormProvider {...form}>
          <form className="min-w-0" id="shipping" onSubmit={pay} noValidate>
            <ShippingFields profile={profile} />
          </form>
        </FormProvider>
        <section
          className="min-h-96 min-w-0 space-y-5 bg-muted/60 p-5 text-sm sm:p-8"
          aria-busy={locked}
        >
          <h2 className="font-display text-4xl">Order review</h2>
          {data && q && (
            <>
              <ul className="divide-y">
                {data.lines.map((line, i) => (
                  <li key={line.id} className="flex justify-between gap-3 py-3">
                    <div>
                      <Link
                        prefetch={false}
                        href={"/product/" + line.products.slug}
                      >
                        {line.products.name}
                      </Link>
                      <p className="mt-1 text-muted-foreground">
                        {line.color} · {line.size} · Qty {line.quantity}
                      </p>
                    </div>
                    {format(q.lineTotals[i])}
                  </li>
                ))}
              </ul>
              <fieldset disabled={locked}>
                <legend className="mb-2 font-medium">Shipping method</legend>
                {data.rates.map((rate) => (
                  <label
                    key={rate.code}
                    className="flex min-h-12 items-center gap-3 border-b"
                  >
                    <input
                      className="accent-foreground"
                      type="radio"
                      name="method"
                      checked={selection.method === rate.code}
                      onChange={() =>
                        change({
                          method:
                            rate.code === "express" ? "express" : "standard",
                        })
                      }
                    />
                    {rate.name}
                    <span className="ml-auto">
                      {rate.price ? format(rate.price) : "Free"}
                    </span>
                  </label>
                ))}
              </fieldset>
              {selection.code ? (
                <div className="flex items-center justify-between">
                  <span>{selection.code}</span>
                  <button
                    disabled={locked}
                    className="py-3 underline"
                    onClick={() => {
                      setInput("");
                      change({ code: null });
                    }}
                  >
                    Remove coupon
                  </button>
                </div>
              ) : (
                <form
                  className="flex border border-input bg-background"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const code = couponCode.safeParse(input);
                    if (code.success) change({ code: code.data });
                    else setMessage(code.error.issues[0].message);
                  }}
                >
                  <input
                    className="min-w-0 flex-1 px-3"
                    placeholder="Coupon code"
                    aria-label="Coupon code"
                    maxLength={40}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                  />
                  <Button disabled={locked} variant="ghost">
                    Apply
                  </Button>
                </form>
              )}
              <dl className="space-y-3">
                {Object.entries({
                  Subtotal: q.subtotal,
                  Discount: q.discount ? -q.discount : 0,
                  Shipping: q.shipping,
                  "Included tax": q.includedTax,
                  "Estimated total": q.total,
                }).map(([name, value]) => (
                  <div
                    className="flex justify-between last:border-t last:pt-4 last:text-lg last:font-medium"
                    key={name}
                  >
                    <dt>{name}</dt>
                    <dd>{format(value)}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
          {busy && <p role="status">Checking prices and availability…</p>}
          {message && <p role="alert">{message}</p>}
          {!data && !busy && (
            <button
              className="underline"
              onClick={() => {
                setBusy(true);
                setMessage("");
                setRetry(retry + 1);
              }}
            >
              Retry
            </button>
          )}
          <Button
            form="shipping"
            type="submit"
            className="h-13 w-full"
            disabled={locked || !q || !!q.couponError}
          >
            <LockKeyhole />
            {form.formState.isSubmitting
              ? "Opening Stripe…"
              : "Continue to Stripe"}
          </Button>
          <p className="text-muted-foreground">
            Test mode · No real charges. Prices include tax.
          </p>
        </section>
      </div>
    </div>
  );
}
