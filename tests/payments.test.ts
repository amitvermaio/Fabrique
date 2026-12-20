import { beforeEach, describe, it, expect, vi } from "vitest";
import {
  refundInput,
  paymentFilters,
  reportingPeriod,
} from "@/schemas/payments";
import { refundPlan, stripeRequest } from "@/server/refunds";
import { comparePayment, type PaymentRow } from "@/lib/payments";
import { refundPayment, resyncPayment } from "@/server/actions/payments";
const m = vi.hoisted(() => ({
  admin: vi.fn(),
  rpc: vi.fn(),
  check: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  replay: vi.fn(),
}));
vi.mock("@/server/queries/settings", () => ({ adminSession: m.admin }));
vi.mock("@/server/queries/payments", () => ({ logPayment: vi.fn() }));
vi.mock("@/server/stripe", () => ({
  testStripe: () => ({ refunds: { create: m.create } }),
}));
vi.mock("@/server/paymentCheck", () => ({ checkStripe: m.check }));
vi.mock("@/server/stripeEvents", () => ({ replayEvents: m.replay }));
vi.mock("@/lib/supabase/admin", () => ({
  serviceClient: () => ({ from: () => ({ update: m.update }) }),
}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const payment = "ac112233-2222-4333-8444-555555555555";
const request = "ac112233-2222-4333-8444-555555555556";
const input = {
  payment,
  request,
  amount: "9.25",
  expected: 9000,
  reason: "requested_by_customer" as const,
  restore: false,
};
const row: PaymentRow = {
  id: payment,
  order_id: request,
  created_at: "2026-12-20",
  currency: "INR",
  amount: 10000,
  status: "partially_refunded",
  stripe_payment_intent: "pi_test",
  pending: false,
  refunded: 1000,
  reason: null,
  request_amount: null,
  request_id: null,
  restore: null,
  request_state: null,
  checked_at: null,
  dispute: null,
  fee: null,
  fee_currency: null,
  method: null,
  stripe_amount: 10000,
  stripe_currency: "INR",
  stripe_refunded: 1000,
  stripe_status: "succeeded",
};
describe("refund rules", () => {
  it("parses exact minor units and binds retries to the server reservation", () => {
    const plan = refundPlan(row, refundInput.parse(input))!;
    expect(plan.requested).toBe(925);
    expect(stripeRequest("pi_test", plan)).toEqual({
      params: {
        payment_intent: "pi_test",
        amount: 925,
        reason: "requested_by_customer",
        metadata: { refund_request: request },
      },
      options: { idempotencyKey: "fabrique-refund-" + request },
    });
  });
  it.each(["0", "-1", "1.005", "90.01", "9e1", " 9", "NaN"])(
    "blocks invalid refund %s",
    (amount) => {
      expect(refundInput.safeParse({ ...input, amount }).success).toBe(false);
    },
  );
  it("requires the full remaining balance to restore stock", () => {
    expect(refundInput.safeParse({ ...input, restore: true }).success).toBe(
      false,
    );
    expect(
      refundPlan(
        row,
        refundInput.parse({ ...input, amount: "90", restore: true }),
      ),
    ).toMatchObject({ requested: 9000, restock: true });
  });
  it("rejects stale, pending, failed, disputed and fully refunded requests", () => {
    for (const patch of [
      { refunded: 2000 },
      { pending: true },
      { request_id: request },
      { status: "failed" },
      { dispute: "needs_response" },
      { status: "refunded" },
    ]) {
      expect(
        refundPlan({ ...row, ...patch }, refundInput.parse(input)),
      ).toBeNull();
    }
  });
  it("compares Stripe and DB balances, currency and payment state", () => {
    expect(comparePayment(row)).toBe("Matched");
    expect(comparePayment({ ...row, stripe_status: null })).toBe("Unchecked");
    for (const patch of [
      { stripe_refunded: 2000 },
      { stripe_currency: "USD" },
      { status: "failed" },
    ])
      expect(comparePayment({ ...row, ...patch })).toBe("Mismatch");
  });
  it("uses inclusive India dates and counts full reporting days", () => {
    expect(
      reportingPeriod(
        paymentFilters.parse({ to: "2026-12-20", days: "7" }),
        new Date(),
      ),
    ).toEqual({
      start_at: "2026-12-13T18:30:00.000Z",
      end_at: "2026-12-20T18:30:00.000Z",
    });
  });
});
describe("Stripe refund action", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    m.admin.mockResolvedValue({
      rpc: m.rpc,
      from: () => ({
        select: () => ({ eq: () => ({ single: () => ({ data: row }) }) }),
      }),
    });
    m.rpc.mockResolvedValue({ error: null });
    m.update.mockReturnValue({ eq: () => ({ eq: () => ({ error: null }) }) });
    m.check.mockResolvedValue({
      amount: 10000,
      refunded: 1000,
      status: "succeeded",
      currency: "INR",
    });
  });
  it("guards refund and resync before Stripe", async () => {
    m.admin.mockResolvedValue(null);
    expect((await refundPayment(input)).ok).toBe(false);
    expect((await resyncPayment(payment)).ok).toBe(false);
    expect(m.check).not.toHaveBeenCalled();
  });
  it("does not call Stripe refunds on a mismatch or racing reservation", async () => {
    m.check.mockResolvedValueOnce({ status: "failed" });
    expect((await refundPayment(input)).ok).toBe(false);
    m.rpc.mockResolvedValueOnce({ error: {} });
    expect((await refundPayment(input)).ok).toBe(false);
    expect(m.create).not.toHaveBeenCalled();
  });
  it("leaves success to the webhook", async () => {
    m.create.mockResolvedValue({ id: "re_test", status: "succeeded" });
    expect((await refundPayment(input)).ok).toBe(true);
    expect(m.rpc).toHaveBeenCalledWith(
      "reserve_refund",
      expect.objectContaining({ requested: 925 }),
    );
    expect(m.update).toHaveBeenCalledWith({
      stripe_id: "re_test",
      state: "submitted",
    });
  });
  it("retains the reservation on timeout", async () => {
    m.create.mockRejectedValue(new Error("timeout"));
    expect((await refundPayment(input)).ok).toBe(false);
    expect(m.update).not.toHaveBeenCalled();
  });
  it("releases the request on a definitive rejection", async () => {
    m.create.mockRejectedValue(
      Object.assign(new Error(), { type: "StripeInvalidRequestError" }),
    );
    expect((await refundPayment(input)).ok).toBe(false);
    expect(m.update).toHaveBeenCalledWith({ state: "failed" });
  });
});
