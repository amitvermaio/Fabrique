import { z } from "zod";
import { priceMinor } from "@/lib/listing";
import { trackingLink } from "./account";
export const statuses = [
  "pending",
  "paid",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "refunded",
  "return_requested",
] as const;
export const payments = [
  "unpaid",
  "pending",
  "succeeded",
  "failed",
  "cancelled",
  "partially_refunded",
  "refunded",
] as const;
export const periods = z.enum(["7", "30", "90"]).catch("30");
const amount = z
  .string()
  .regex(/^\d{1,7}(\.\d{1,2})?$/)
  .optional()
  .catch(undefined);
export const sortOptions = {
  newest: "Newest first",
  oldest: "Oldest first",
  highest: "Highest total",
  lowest: "Lowest total",
  customer: "Customer A–Z",
  status: "Order status",
};
export const filters = z.object({
  q: z.string().trim().min(1).max(120).optional().catch(undefined),
  status: z.enum(statuses).optional().catch(undefined),
  payment: z.enum(payments).optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
  min: amount,
  max: amount,
  sort: z
    .enum(["newest", "oldest", "highest", "lowest", "customer", "status"])
    .catch("newest"),
  page: z.coerce.number().int().min(1).max(100000).catch(1),
});
export type Filters = z.output<typeof filters>;
export function sqlFilters(f: Filters) {
  return {
    q: f.q,
    status: f.status,
    payment: f.payment,
    from: f.from,
    to: f.to,
    min: f.min ? priceMinor(f.min) : undefined,
    max: f.max ? priceMinor(f.max) : undefined,
  };
}
export function params(f: Filters) {
  return new URLSearchParams(
    Object.entries(f).flatMap(([k, v]) => (v ? [[k, String(v)]] : [])),
  ).toString();
}
export const command = z
  .object({
    ids: z
      .array(z.uuid())
      .min(1)
      .max(50)
      .refine((ids) => new Set(ids).size === ids.length),
    operation: z.enum([
      "processing",
      "shipped",
      "delivered",
      "cancelled",
      "expire",
      "note",
      "tracking",
    ]),
    note: z.string().trim().max(2000).optional(),
    tracking: z
      .string()
      .trim()
      .max(120)
      .regex(/^[^\r\n]*$/)
      .optional(),
    url: z.union([z.literal(""), trackingLink]).optional(),
  })
  .refine((v) => v.operation !== "note" || !!v.note, "Enter a note.")
  .refine(
    (v) => v.operation !== "tracking" || !!v.tracking,
    "Enter the tracking number.",
  )
  .refine(
    (v) =>
      !["expire", "tracking", "note"].includes(v.operation) ||
      v.ids.length === 1,
    "Choose a single order.",
  );
export type Command = z.infer<typeof command>;
export const transitions: Record<string, Command["operation"][]> = {
  pending: ["expire"],
  paid: ["processing", "cancelled"],
  processing: ["shipped", "cancelled"],
  shipped: ["delivered"],
};
export const labels = {
  processing: "Start processing",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  cancelled: "Cancel order",
  expire: "Expire checkout",
  tracking: "Save tracking",
  note: "Add note",
};
const count = z.number().int().nonnegative();
export const metrics = z.object({
  daily: z.array(
    z.object({ day: z.iso.date(), orders: count, revenue: count }),
  ),
  attempts: count,
  converted: count,
  captured: count,
  customers: count,
  lowCount: count,
  low: z.array(
    z.object({
      name: z.string(),
      sku: z.string(),
      stock: count,
      threshold: count,
    }),
  ),
  top: z.array(z.object({ name: z.string(), units: count, gross: count })),
});
export type Metrics = z.infer<typeof metrics>;
