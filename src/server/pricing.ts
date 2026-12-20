import type { Database } from "@/types/database";
import { money } from "@/lib/catalog";
type Tables = Database["public"]["Tables"];
export type Rate = Pick<
  Tables["shipping_methods"]["Row"],
  "code" | "name" | "currency" | "price" | "free_from"
> & { tax_bps?: number };
export type Offer = Pick<
  Tables["coupons"]["Row"],
  | "active"
  | "percent_off"
  | "amount_off"
  | "starts_at"
  | "ends_at"
  | "minimum"
  | "currency"
  | "max_discount"
  | "usage_limit"
  | "per_customer_limit"
> & { total_count: number; customer_count: number };
type Line = {
  price: number;
  currency: string;
  quantity: number;
  stock: number;
};
const valid = (n: number) =>
  Number.isSafeInteger(n) && n >= 0 && n <= 2147483647;

function validate(
  offer: Offer,
  subtotal: number,
  currency: string,
  now: number,
) {
  const c = offer;
  if (!c.active || currency !== c.currency || !(Date.parse(c.starts_at) <= now))
    return "Coupon is not available.";
  if (c.ends_at !== null && !(Date.parse(c.ends_at) > now))
    return "This coupon has expired.";
  if (c.usage_limit !== null && c.total_count >= c.usage_limit)
    return "Coupon usage limit reached.";
  if (c.customer_count >= c.per_customer_limit)
    return "You have reached the limit for this coupon.";
  if (subtotal < c.minimum)
    return "Minimum spend is " + money(c.minimum, currency) + ".";
  if (
    (c.percent_off === null) === (c.amount_off === null) ||
    (c.percent_off !== null &&
      (!Number.isInteger(c.percent_off) ||
        c.percent_off < 1 ||
        c.percent_off > 70 ||
        !valid(c.max_discount) ||
        !c.max_discount)) ||
    (c.amount_off !== null && (!valid(c.amount_off) || !c.amount_off))
  )
    return "Invalid coupon.";
  return null;
}

// All amounts are database minor units. Keep rounding aligned with place_order.
export function priceCart(
  lines: Line[],
  rate: Rate,
  offer?: Offer | null,
  now = Date.now(),
) {
  const currency = rate.currency;
  if (
    !valid(rate.price) ||
    (rate.code === "express" && !rate.price) ||
    (rate.free_from !== null && !valid(rate.free_from)) ||
    lines.length > 100
  )
    throw Error("Invalid shipping or cart");
  let subtotal = 0;
  const lineTotals = lines.map((l) => {
    if (
      l.currency !== currency ||
      !valid(l.price) ||
      !Number.isInteger(l.quantity) ||
      l.quantity < 1 ||
      l.quantity > 99 ||
      !valid(l.stock) ||
      l.stock < l.quantity
    )
      throw Error("Unavailable variant");
    const amount = l.price * l.quantity;
    subtotal += amount;
    if (!valid(subtotal)) throw Error("Cart total is too large");
    return amount;
  });
  const couponError =
    offer === null
      ? "Coupon not found."
      : offer
        ? validate(offer, subtotal, currency, now)
        : null;
  const discount =
    offer && !couponError
      ? Math.min(
          subtotal,
          offer.amount_off ??
            Math.min(
              offer.max_discount,
              Math.floor((subtotal * offer.percent_off!) / 100),
            ),
        )
      : 0;
  const net = subtotal - discount;
  const threshold = rate.code === "standard" ? rate.free_from : null;
  const remaining = threshold === null ? null : Math.max(0, threshold - net);
  const shipping = !lines.length || remaining === 0 ? 0 : rate.price;
  // Catalog prices include tax, so there is no additional charge.
  const tax = 0;
  const total = net + shipping + tax;
  if (!valid(total)) throw Error("Cart total is too large");
  return {
    subtotal,
    discount,
    shipping,
    tax,
    includedTax: Math.round(
      (net * (rate.tax_bps ?? 0)) / (10000 + (rate.tax_bps ?? 0)),
    ),
    total,
    currency,
    couponError,
    remaining,
    threshold,
    lineTotals,
  };
}
export type Quote = ReturnType<typeof priceCart>;
