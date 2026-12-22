import { z } from "zod";
export const slugSchema = z
  .string()
  .max(120)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const querySchema = z.string().trim().min(2).max(100);
const list = z
  .preprocess(
    (v) => (typeof v === "string" ? [v] : v),
    z.array(z.string().trim().min(1).max(80)).max(60),
  )
  .catch([]);
const amount = z
  .string()
  .regex(/^\d{1,7}(\.\d{1,2})?$/)
  .optional()
  .catch(undefined);
export const filtersSchema = z.object({
  q: querySchema.catch(""),
  type: list,
  discount: z
    .enum(["1", "10", "20", "30", "40", "50"])
    .optional()
    .catch(undefined),
  size: list,
  color: list,
  brand: list,
  min: amount,
  max: amount,
  rating: z.enum(["1", "2", "3", "4", "5"]).optional().catch(undefined),
  stock: z.literal("1").optional().catch(undefined),
  sort: z
    .enum(["featured", "newest", "price-low", "price-high", "rating"])
    .catch("featured"),
  page: z.coerce.number().int().positive().max(100000).catch(1),
});
export type Filters = z.infer<typeof filtersSchema>;
export type Params = Record<string, string | string[] | undefined>;
export const pinSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d{5}$/, "Enter a six-digit Indian PIN code.");
