import Stripe from "stripe";
import { z } from "zod";
const metadata = z.object({ order_id: z.uuid(), attempt_key: z.uuid() });
const id = z.string().regex(/^pi_[a-zA-Z0-9_]+$/);
const currency = z.string().length(3);
const amount = z.int().positive();
const session = z.string().startsWith("cs_test_");
const envelope = z.object({
  id: z.string().startsWith("evt_"),
  livemode: z.literal(false),
  type: z.string(),
  data: z.object({ object: z.record(z.string(), z.unknown()) }),
});
const checkout = z.object({
  id: session,
  mode: z.literal("payment"),
  amount_total: amount,
  currency,
  payment_status: z.string(),
  payment_intent: id.nullish(),
});
const payment = z.object({
  id,
  currency,
  amount,
  amount_received: z.int().nonnegative(),
  status: z.string(),
});
const charge = z.object({
  id: z.string().startsWith("ch_"),
  currency,
  amount,
  amount_refunded: amount,
  payment_intent: id,
});
const refund = z.object({
  id: z.string().startsWith("re_"),
  amount,
  status: z.enum(["pending", "failed", "cancelled", "succeeded"]).optional(),
  request_id: z.uuid().optional(),
});
export type StripeNotice = {
  event: string;
  type: string;
  order: string;
  key: string;
  kind: "paid" | "expired" | "failed" | "refund";
  intent?: string;
  session?: string;
  amount?: number;
  currency?: string;
  refunded?: number;
  refunds?: z.infer<typeof refund>[];
};
type Services = {
  inspect?: (
    intent: string,
    event: { id: string; type: string },
  ) => Promise<void>;
  refundIntent?: (intent: string) => Promise<unknown>;
  apply: (notice: StripeNotice) => Promise<void>;
  refunds: (charge: string) => Promise<z.infer<typeof refund>[]>;
  intentMetadata: (intent: string) => Promise<unknown>;
};
async function notice(
  data: z.infer<typeof envelope>,
  services: Services,
): Promise<StripeNotice | null> {
  const {
    id: event,
    type,
    data: { object },
  } = data;
  if (type.startsWith("charge.dispute.") || type === "charge.updated") {
    if (object.payment_intent)
      await services.inspect?.(id.parse(object.payment_intent), {
        id: event,
        type,
      });
    return null;
  }
  if (
    [
      "refund.created",
      "refund.updated",
      "refund.failed",
      "charge.refund.updated",
    ].includes(type)
  ) {
    if (!object.payment_intent || !object.charge) return null;
    const intent = id.parse(object.payment_intent);
    const pi = payment
      .extend({ metadata: z.unknown() })
      .parse(await services.refundIntent?.(intent));
    const tags = metadata.safeParse(pi.metadata);
    if (!tags.success) return null;
    if (pi.id !== intent) throw Error("Wrong intent");
    const refunds = z
      .array(refund)
      .min(1)
      .parse(
        await services.refunds(
          z.string().startsWith("ch_").parse(object.charge),
        ),
      );
    if (!refunds.some((r) => r.id === object.id))
      throw Error("Refund not visible yet");
    return {
      event,
      type,
      kind: "refund",
      order: tags.data.order_id,
      key: tags.data.attempt_key,
      intent,
      amount: pi.amount,
      currency: pi.currency,
      refunds,
    };
  }
  const supported = [
    "checkout.session.completed",
    "checkout.session.expired",
    "payment_intent.succeeded",
    "payment_intent.payment_failed",
    "charge.refunded",
  ];
  if (!supported.includes(type)) return null;
  let tags = object.metadata;
  if (
    type === "charge.refunded" &&
    !metadata.safeParse(tags).success &&
    id.safeParse(object.payment_intent).success
  )
    tags = await services.intentMetadata(id.parse(object.payment_intent));
  const m = metadata.safeParse(tags);
  if (!m.success) return null;
  const base = { event, type, order: m.data.order_id, key: m.data.attempt_key };
  if (type.startsWith("checkout.")) {
    const s = checkout.parse(object);
    if (type === "checkout.session.expired")
      return { ...base, session: s.id, kind: "expired" };
    if (s.payment_status !== "paid") return null;
    return {
      ...base,
      session: s.id,
      kind: "paid",
      intent: id.parse(s.payment_intent),
      amount: s.amount_total,
      currency: s.currency,
    };
  }
  if (type === "charge.refunded") {
    const ch = charge.parse(object);
    const refunds = z
      .array(refund)
      .min(1)
      .parse(await services.refunds(ch.id));
    return {
      ...base,
      kind: "refund",
      intent: ch.payment_intent,
      amount: ch.amount,
      currency: ch.currency,
      refunded: ch.amount_refunded,
      refunds,
    };
  }
  const p = payment.parse(object);
  const paid = type === "payment_intent.succeeded";
  if (paid && (p.status !== "succeeded" || p.amount_received !== p.amount))
    throw Error("Unsettled payment");
  return {
    ...base,
    kind: paid ? "paid" : "failed",
    intent: p.id,
    amount: p.amount,
    currency: p.currency,
  };
}
export async function receiveStripe(
  raw: string,
  signature: string | null,
  secret: string,
  services: Services,
) {
  if (!signature || !secret) return 400;
  const timestamp = signature
    .split(",")
    .find((part) => part.startsWith("t="))
    ?.slice(2);
  if (
    !timestamp ||
    !/^\d{1,12}$/.test(timestamp) ||
    Math.abs(Math.floor(Date.now() / 1000) - Number(timestamp)) > 300
  )
    return 400;
  let event: Stripe.Event;
  try {
    event = Stripe.webhooks.constructEvent(raw, signature, secret);
  } catch {
    return 400;
  }
  return applyProviderEvent(event, services);
}
// Called only after signature verification or from the authenticated Stripe events API.
export async function applyProviderEvent(
  event: Stripe.Event,
  services: Services,
) {
  const data = envelope.safeParse(event);
  if (!data.success) return 400;
  try {
    const message = await notice(data.data, services);
    if (message) await services.apply(message);
    return 200;
  } catch {
    return 503;
  }
}
