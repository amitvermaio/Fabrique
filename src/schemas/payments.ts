import { z } from "zod";
import { payments, periods } from "./admin";
import { priceMinor } from "@/lib/listing";
export const reasons = {
  requested_by_customer: "Requested by customer",
  duplicate: "Duplicate payment",
  fraudulent: "Fraudulent payment",
};
export const refundInput = z
  .object({
    returnId: z.uuid().optional(),
    payment: z.uuid(),
    request: z.uuid(),
    expected: z.int().positive(),
    reason: z.enum(["requested_by_customer", "duplicate", "fraudulent"]),
    amount: z
      .string()
      .regex(/^\d{1,8}(\.\d{1,2})?$/, "Enter up to two decimal places.")
      .transform(priceMinor)
      .pipe(z.int().positive("Enter a positive amount.")),
    restore: z.boolean(),
  })
  .refine((v) => v.amount <= v.expected, "Refund exceeds the available amount.")
  .refine(
    (v) => !v.restore || v.amount === v.expected,
    "Only a full refund can restore all items.",
  );
export type RefundInput = z.input<typeof refundInput>;
export const paymentFilters = z.object({
  view: z.enum(["all", "issues", "reconcile"]).catch("all"),
  days: periods,
  status: z.enum(payments).exclude(["unpaid"]).optional().catch(undefined),
  method: z
    .string()
    .trim()
    .regex(/^[a-z0-9_]{1,50}$/)
    .optional()
    .catch(undefined),
  q: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_-]{1,128}$/)
    .optional()
    .catch(undefined),
  from: z.iso.date().optional().catch(undefined),
  to: z.iso.date().optional().catch(undefined),
  page: z.coerce.number().int().min(1).max(100000).catch(1),
});
export type PaymentFilters = z.output<typeof paymentFilters>;
export function paymentParams(f: PaymentFilters) {
  return new URLSearchParams(
    Object.entries(f).flatMap(([k, v]) => (v ? [[k, String(v)]] : [])),
  ).toString();
}
export function reportingPeriod(f: PaymentFilters, now: Date) {
  const day = 86400000;
  const today = Math.floor((now.getTime() + 19800000) / day) * day - 19800000;
  const end = f.to ? Date.parse(f.to + "T00:00:00+05:30") + day : today + day;
  const start = f.from
    ? Date.parse(f.from + "T00:00:00+05:30")
    : end - Number(f.days) * day;
  return {
    start_at: new Date(start).toISOString(),
    end_at: new Date(end).toISOString(),
  };
}
