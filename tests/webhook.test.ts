import { beforeEach, describe, it, expect, vi } from "vitest";
import Stripe from "stripe";
import { receiveStripe } from "@/server/webhook";
import { sessionParams } from "@/server/session";

const secret = "whsec_fixture";
const metadata = {
  order_id: "e3333333-aaaa-4111-8111-222222222222",
  attempt_key: "e1111111-aaaa-4111-8111-222222222222",
};
const pi = {
  id: "pi_fixture",
  amount: 249900,
  currency: "inr",
  amount_received: 249900,
  status: "succeeded",
  metadata,
};
const session = {
  id: "cs_test_fixture",
  mode: "payment",
  amount_total: 249900,
  currency: "inr",
  payment_status: "paid",
  payment_intent: pi.id,
  metadata,
};
const services = {
  inspect: vi.fn(),
  refundIntent: vi.fn(),
  apply: vi.fn(),
  intentMetadata: vi.fn(),
  refunds: vi.fn(),
};
function dispatch(type: string, object: object, live = false) {
  const raw = JSON.stringify({
    type,
    livemode: live,
    id: "evt_fixture",
    data: { object },
  });
  const signature = Stripe.webhooks.generateTestHeaderString({
    payload: raw,
    secret,
  });
  return receiveStripe(raw, signature, secret, services);
}
beforeEach(() => vi.resetAllMocks());
describe("Stripe webhook", () => {
  it("requires the original signed bytes and rejects live events", async () => {
    const payload = JSON.stringify({
      type: "payment_intent.succeeded",
      id: "evt_test",
      livemode: false,
      data: { object: pi },
    });
    const signature = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret,
    });
    expect(await receiveStripe(payload, null, secret, services)).toBe(400);
    expect(
      await receiveStripe(payload + " ", signature, secret, services),
    ).toBe(400);
    expect(await dispatch("payment_intent.succeeded", pi, true)).toBe(400);
    expect(services.apply).not.toHaveBeenCalled();
  });
  it("routes both success signals to the same order and intent", async () => {
    expect(await dispatch("checkout.session.completed", session)).toBe(200);
    expect(await dispatch("payment_intent.succeeded", pi)).toBe(200);
    for (const [msg] of services.apply.mock.calls)
      expect(msg).toMatchObject({
        event: "evt_fixture",
        kind: "paid",
        order: metadata.order_id,
        key: metadata.attempt_key,
        amount: 249900,
        intent: pi.id,
      });
    expect(services.apply).toHaveBeenCalledTimes(2);
  });
  it("never fulfills an unpaid or unrelated session", async () => {
    expect(
      await dispatch("checkout.session.completed", {
        ...session,
        payment_status: "unpaid",
      }),
    ).toBe(200);
    expect(
      await dispatch("payment_intent.succeeded", { ...pi, metadata: {} }),
    ).toBe(200);
    expect(
      await dispatch("payment_intent.succeeded", { ...pi, amount_received: 1 }),
    ).toBe(503);
    expect(await dispatch("customer.created", {})).toBe(200);
    expect(services.apply).not.toHaveBeenCalled();
  });
  it("distinguishes a retryable decline from terminal expiry", async () => {
    await dispatch("payment_intent.payment_failed", {
      ...pi,
      status: "requires_payment_method",
      amount_received: 0,
    });
    expect(services.apply).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "failed", intent: pi.id }),
    );
    await dispatch("checkout.session.expired", {
      ...session,
      payment_intent: null,
      payment_status: "unpaid",
    });
    expect(services.apply).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "expired", session: session.id }),
    );
  });
  it("retrieves refund IDs and handles missing charge metadata", async () => {
    services.intentMetadata.mockResolvedValue(metadata);
    const refunds = [{ id: "re_test", amount: 900 }];
    services.refunds.mockResolvedValue(refunds);
    expect(
      await dispatch("charge.refunded", {
        id: "ch_test",
        payment_intent: pi.id,
        amount: pi.amount,
        amount_refunded: 900,
        currency: "inr",
      }),
    ).toBe(200);
    expect(services.apply).toHaveBeenCalledWith(
      expect.objectContaining({ kind: "refund", refunded: 900, refunds }),
    );
  });
  it("returns a retryable response for persistence or email errors", async () => {
    services.apply.mockRejectedValueOnce(Error("Temporary"));
    expect(await dispatch("payment_intent.succeeded", pi)).toBe(503);
    expect(await dispatch("payment_intent.succeeded", pi)).toBe(200);
    expect(services.apply.mock.calls[0][0]).toEqual(
      services.apply.mock.calls[1][0],
    );
  });
  it("checks disputed charges without changing fulfillment", async () => {
    expect(
      await dispatch("charge.dispute.created", { payment_intent: pi.id }),
    ).toBe(200);
    expect(services.inspect).toHaveBeenCalledWith(pi.id, {
      id: "evt_fixture",
      type: "charge.dispute.created",
    });
    expect(services.apply).not.toHaveBeenCalled();
  });
  it.each(["pending", "failed", "succeeded"])(
    "uses current Stripe refund state %s",
    async (status) => {
      services.refundIntent.mockResolvedValue(pi);
      const refunds = [
        {
          id: "re_test",
          amount: 250,
          status,
          request_id: metadata.attempt_key,
        },
      ];
      services.refunds.mockResolvedValue(refunds);
      expect(
        await dispatch("refund.updated", {
          id: "re_test",
          charge: "ch_test",
          payment_intent: pi.id,
        }),
      ).toBe(200);
      expect(services.apply).toHaveBeenCalledWith(
        expect.objectContaining({ kind: "refund", intent: pi.id, refunds }),
      );
    },
  );
  it("propagates order metadata and fixes the server amount", () => {
    const params = sessionParams({
      id: metadata.order_id,
      key: metadata.attempt_key,
      email: "test@example.invalid",
      total: 249900,
      site: "http://localhost:3000",
      expires: "2030-01-01T00:00:00Z",
    });
    expect(params.metadata).toEqual(metadata);
    expect(params.payment_intent_data?.metadata).toEqual(metadata);
    expect(params.line_items?.[0].price_data?.unit_amount).toBe(249900);
    expect(params.success_url).toContain("/order/success?order=");
  });
});

it("rejects signed timestamps beyond either end of the five-minute window", async () => {
  const payload = JSON.stringify({
    id: "evt_fixture",
    type: "payment_intent.succeeded",
    livemode: false,
    data: { object: pi },
  });
  for (const delta of [-600, 600]) {
    const header = Stripe.webhooks.generateTestHeaderString({
      payload,
      secret,
      timestamp: Math.floor(Date.now() / 1000) + delta,
    });
    expect(await receiveStripe(payload, header, secret, services)).toBe(400);
  }
});
