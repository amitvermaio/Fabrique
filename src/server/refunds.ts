import { refundInput } from "@/schemas/payments";
import { canRefund, type PaymentRow } from "@/lib/payments";
import type { z } from "zod";
export function refundPlan(p: PaymentRow, input: z.output<typeof refundInput>) {
  if (
    !canRefund(p) ||
    p.id !== input.payment ||
    input.expected !== p.amount - p.refunded ||
    input.amount > p.amount - p.refunded ||
    p.currency !== "INR"
  )
    return null;
  return {
    rid: input.request,
    pid: p.id,
    requested: input.amount,
    expected: p.amount - p.refunded,
    why: input.reason,
    restock: input.restore,
  };
}
export function stripeRequest(
  intent: string,
  plan: NonNullable<ReturnType<typeof refundPlan>>,
) {
  return {
    params: {
      payment_intent: intent,
      amount: plan.requested,
      reason: plan.why,
      metadata: { refund_request: plan.rid },
    },
    options: { idempotencyKey: "fabrique-refund-" + plan.rid },
  };
}
