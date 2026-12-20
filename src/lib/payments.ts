import type { Database } from "@/types/database";
export type PaymentRow = Database["public"]["Views"]["admin_payments"]["Row"];
export function comparePayment(
  p: Pick<
    PaymentRow,
    | "amount"
    | "currency"
    | "status"
    | "refunded"
    | "stripe_amount"
    | "stripe_currency"
    | "stripe_status"
    | "stripe_refunded"
  >,
) {
  if (!p.stripe_status) return "Unchecked";
  const expected =
    p.stripe_status === "succeeded"
      ? p.stripe_refunded === p.amount
        ? "refunded"
        : p.stripe_refunded
          ? "partially_refunded"
          : "succeeded"
      : p.stripe_status === "requires_payment_method"
        ? "failed"
        : p.stripe_status === "canceled"
          ? "cancelled"
          : "pending";
  return expected === p.status &&
    p.amount === p.stripe_amount &&
    p.refunded === p.stripe_refunded &&
    p.currency === p.stripe_currency
    ? "Matched"
    : "Mismatch";
}
export function canRefund(
  p: Pick<
    PaymentRow,
    "status" | "pending" | "request_id" | "dispute" | "amount" | "refunded"
  >,
) {
  return (
    ["succeeded", "partially_refunded"].includes(p.status) &&
    !p.pending &&
    !p.request_id &&
    p.amount > p.refunded &&
    (!p.dispute || ["won", "warning_closed", "prevented"].includes(p.dispute))
  );
}
