import { z } from "zod";
import { couponCode, method } from "./cart";
import { priceMinor } from "@/lib/listing";
const amount = z
  .string()
  .regex(
    /^\d{1,7}(\.\d{1,2})?$/,
    "Enter a rupee amount with at most two decimal places.",
  )
  .transform(priceMinor);
const positive = amount.refine(
  (n) => n > 0,
  "Discounts and caps must be positive.",
);
const count = z.coerce.number().int().min(1).max(2147483647);
const date = z
  .string()
  .refine(
    (s) =>
      !s ||
      (/^\d{4}-\d\d-\d\dT\d\d:\d\d(:\d\d(\.\d+)?)?$/.test(s) &&
        Number.isFinite(Date.parse(s + "Z"))),
    "Check the expiry (UTC).",
  )
  .transform((s) => (s ? new Date(s + "Z").toISOString() : null));
export const settings = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("rate"),
      code: method,
      price: amount,
      free_from: amount.optional(),
    })
    .refine(
      (v) => (v.code === "standard" ? v.free_from !== undefined : v.price > 0),
      "Set a standard threshold and a positive express price.",
    ),
  z
    .object({
      kind: z.literal("coupon"),
      id: z.uuid().optional(),
      code: couponCode,
      active: z.literal("on").optional(),
      minimum: amount,
      ends_at: date,
      usage_limit: z.union([z.literal("").transform(() => null), count]),
      per_customer_limit: count,
      max_discount: positive,
      percent_off: z.union([
        z.literal("").transform(() => null),
        z.coerce.number().int().min(1).max(70),
      ]),
      amount_off: z.union([z.literal("").transform(() => null), positive]),
    })
    .refine(
      (v) => (v.percent_off === null) !== (v.amount_off === null),
      "Choose either a percentage or a fixed amount.",
    ),
]);
