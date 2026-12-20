import { z } from "zod";
const id = z.uuid();
const quantities = z
  .record(id, z.int().min(1).max(99))
  .refine((q) => Object.keys(q).length <= 100);
export const couponCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[A-Z0-9_-]{3,40}$/,
    "Use 3–40 letters, numbers, dashes or underscores.",
  );
export const method = z.enum(["standard", "express"]);
export const basket = z.object({
  quantities,
  later: quantities.default({}),
  saved: z.array(id).max(250),
  method: method.default("standard"),
  code: couponCode.nullable().default(null),
});
export const snapshot = basket.extend({
  revision: z.int().nonnegative(),
  merged: z.boolean(),
});
export const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("reorder"), quantities }),
  z.object({ type: z.literal("refresh") }),
  z.object({ type: z.literal("add"), id }),
  z.object({ type: z.literal("increase"), id }),
  z.object({ type: z.literal("decrease"), id }),
  z.object({ type: z.literal("remove"), id }),
  z.object({ type: z.literal("later"), id }),
  z.object({ type: z.literal("restore"), id }),
  z.object({ type: z.literal("forget"), id }),
  z.object({ type: z.literal("favorite"), id, save: z.boolean() }),
  z.object({ type: z.literal("move"), id, product: id }),
  z.object({ type: z.literal("shipping"), method }),
  z.object({ type: z.literal("coupon"), code: couponCode.nullable() }),
]);
export const request = z.object({
  action,
  guest: basket.nullable(),
  token: id,
  viewer: id.nullable(),
});
export type Action = z.infer<typeof action>;
export type Basket = z.infer<typeof basket>;
export type RequestData = z.infer<typeof request>;
export function emptyBasket(): Basket {
  return {
    quantities: {},
    later: {},
    saved: [],
    method: "standard",
    code: null,
  };
}
