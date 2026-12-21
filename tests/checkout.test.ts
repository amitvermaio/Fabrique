vi.mock("@/server/rateLimit", () => ({
  permit: async () => true,
  slowDown: "Wait",
}));
import { vi, it, expect, beforeEach, afterEach } from "vitest";
import { beginCheckout } from "@/server/actions/checkout";
import { confirmOrder } from "@/server/confirmation";
import type { CheckoutInput } from "@/schemas/checkout";
const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  create: vi.fn(),
  set: vi.fn(),
  send: vi.fn(),
  single: vi.fn(),
  update: vi.fn(),
  identity: vi.fn(),
  insert: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ cookies: async () => ({ set: mocks.set }) }));
vi.mock("@/server/queries/checkout", () => ({
  identity: mocks.identity,
  checkoutQuote: async () => ({ quote: { total: 249900 } }),
}));
vi.mock("@/server/stripe", () => ({
  testStripe: () => ({ checkout: { sessions: { create: mocks.create } } }),
}));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: mocks.send };
  },
}));
vi.mock("@/lib/supabase/admin", () => ({
  serviceClient: () => ({
    rpc: mocks.rpc,
    from: () => ({
      select() {
        return this;
      },
      eq() {
        return this;
      },
      is() {
        return this;
      },
      update(row: unknown) {
        mocks.update(row);
        return this;
      },
      single: mocks.single,
    }),
  }),
}));
const oid = "e1111111-2222-4333-8444-aaaaaaaaaaaa";
const input: CheckoutInput = {
  form: {
    recipient: "Test User",
    line1: "32 Test Road",
    line2: "",
    postal_code: "110001",
    city: "Delhi",
    region: "Delhi",
    country: "IN",
    phone: "9876543210",
    email: "guest@example.invalid",
    save: false,
  },
  selection: {
    direct: false,
    quantities: { [oid]: 1 },
    method: "standard",
    code: null,
  },
  token: oid,
  viewer: null,
};
const attempt = {
  attempt_key: oid,
  expires_at: "2030-01-01T00:00:00Z",
  access_token: "private",
};
const session = {
  id: "cs_test_fixture",
  url: "https://checkout.stripe.com/fixture",
  livemode: false,
  currency: "inr",
  amount_total: 249900,
};
beforeEach(() => {
  vi.resetAllMocks();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.invalid");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_fixture");
  vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_fixture");
  vi.stubEnv("EMAIL_FROM", "store@example.invalid");
  vi.stubEnv("RESEND_API_KEY", "fixture");
  mocks.identity.mockResolvedValue({ user: null });
  mocks.rpc.mockResolvedValue({ data: oid });
  mocks.create.mockResolvedValue(session);
});
afterEach(() => vi.unstubAllEnvs());
it("reserves from the server quote, binds the hosted session, and protects guest access", async () => {
  mocks.single.mockResolvedValue({ data: attempt });
  expect(await beginCheckout(input)).toEqual({ ok: true, data: session.url });
  expect(mocks.rpc).toHaveBeenCalledWith("reserve_checkout", {
    payload: expect.objectContaining({
      expected: 249900,
      owner: null,
      from_cart: true,
    }),
  });
  expect(mocks.create).toHaveBeenCalledWith(
    expect.objectContaining({
      customer_email: input.form.email,
      metadata: { attempt_key: oid, order_id: oid },
    }),
    { idempotencyKey: "checkout/" + oid },
  );
  expect(mocks.set).toHaveBeenCalledWith(
    "fabrique-order-" + oid,
    "private",
    expect.objectContaining({ secure: true, httpOnly: true, sameSite: "lax" }),
  );
  expect(mocks.update).toHaveBeenCalledWith({ session_id: session.id });
});
it("uses the authenticated owner and email when saving a new address", async () => {
  mocks.single.mockResolvedValue({ data: attempt });
  mocks.identity.mockResolvedValue({
    user: { id: oid, email: "owner@example.invalid" },
    db: { from: () => ({ insert: mocks.insert }) },
  });
  mocks.insert.mockResolvedValue({ error: null });
  expect(
    (
      await beginCheckout({
        ...input,
        viewer: oid,
        form: { ...input.form, save: true },
      })
    ).ok,
  ).toBe(true);
  expect(mocks.insert).toHaveBeenCalledWith(
    expect.objectContaining({ user_id: oid, city: "Delhi" }),
  );
  expect(mocks.rpc).toHaveBeenCalledWith("reserve_checkout", {
    payload: expect.objectContaining({
      owner: oid,
      email: "owner@example.invalid",
    }),
  });
  expect(mocks.set).not.toHaveBeenCalled();
});
it("releases a reservation if Stripe creation fails", async () => {
  mocks.single.mockResolvedValue({ data: attempt });
  mocks.create.mockRejectedValue(Error("Unavailable"));
  expect((await beginCheckout(input)).ok).toBe(false);
  expect(mocks.rpc).toHaveBeenLastCalledWith("abort_checkout", { oid });
});
it("blocks non-test keys and invalid checkout inputs before reservation", async () => {
  vi.stubEnv("STRIPE_SECRET_KEY", "invalid");
  expect((await beginCheckout(input)).ok).toBe(false);
  expect(
    (
      await beginCheckout({
        ...input,
        form: { ...input.form, postal_code: "" },
      })
    ).ok,
  ).toBe(false);
  expect(mocks.rpc).not.toHaveBeenCalled();
});
it("sends one confirmation with a stable provider key and handles a duplicate claim", async () => {
  mocks.rpc
    .mockResolvedValueOnce({ data: true })
    .mockResolvedValueOnce({ data: false });
  mocks.single
    .mockResolvedValueOnce({
      data: {
        email: input.form.email,
        total: 249900,
        currency: "INR",
        order_items: [],
      },
    })
    .mockResolvedValueOnce({ data: { reply_email: "support@example.invalid" } })
    .mockResolvedValueOnce({
      data: { mail_sent_at: "sent", mail_queued_at: "queued" },
    });
  mocks.send.mockResolvedValue({ data: { id: "mail_one" } });
  await confirmOrder(oid);
  await confirmOrder(oid);
  expect(mocks.send).toHaveBeenCalledTimes(1);
  expect(mocks.send).toHaveBeenCalledWith(
    expect.objectContaining({
      to: input.form.email,
      replyTo: "support@example.invalid",
    }),
    { idempotencyKey: "confirmation/" + oid },
  );
});
