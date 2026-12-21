vi.mock("@/server/rateLimit", () => ({
  permit: async () => true,
  slowDown: "Wait",
}));
vi.mock("@/server/queries/storeInfo", () => ({
  replyAddress: async () => undefined,
}));
import { afterEach, beforeEach, it, expect, vi } from "vitest";
import { editAccount } from "@/server/actions/account";
import { requestReturn } from "@/server/actions/returns";
import { deliverUpdates } from "@/server/accountMail";
const mocks = vi.hoisted(() => ({
  identity: vi.fn(),
  order: vi.fn(),
  rpc: vi.fn(),
  signIn: vi.fn(),
  updateUser: vi.fn(),
  send: vi.fn(),
  mark: vi.fn(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/server/queries/account", () => ({ customerOrder: mocks.order }));
vi.mock("@/server/queries/checkout", () => ({ identity: mocks.identity }));
vi.mock("@/server/queries/publicClient", () => ({
  publicClient: () => ({
    auth: { signInWithPassword: mocks.signIn, signOut: vi.fn() },
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({
  serviceClient: () => ({
    rpc: mocks.rpc,
    storage: { from: () => ({}) },
    from: () => ({ update: () => ({ eq: mocks.mark }) }),
  }),
}));
vi.mock("resend", () => ({
  Resend: class {
    emails = { send: mocks.send };
  },
}));
const owner = "ac112233-2222-4333-8444-555555555555";
const item = "ac112233-2222-4333-8444-555555555556";
function form(rows: Record<string, string>) {
  const f = new FormData();
  for (const [key, value] of Object.entries(rows)) f.append(key, value);
  return f;
}
const password = form({
  action: "password",
  current: "old-value",
  password: "next-value",
  confirm: "next-value",
});
beforeEach(() => {
  vi.resetAllMocks();
  mocks.identity.mockResolvedValue({
    db: { auth: { updateUser: mocks.updateUser } },
    user: { id: owner, email: "customer@example.invalid" },
  });
});
afterEach(() => vi.unstubAllEnvs());
it("verifies the existing password and identity before rotation", async () => {
  mocks.signIn.mockResolvedValueOnce({ error: true });
  expect((await editAccount(password)).ok).toBe(false);
  expect(mocks.updateUser).not.toHaveBeenCalled();
  mocks.signIn.mockResolvedValueOnce({ data: { user: { id: owner } } });
  mocks.updateUser.mockResolvedValue({ error: null });
  expect((await editAccount(password)).ok).toBe(true);
  expect(mocks.updateUser).toHaveBeenCalledTimes(1);
});
it("only submits eligible delivered quantities with the session owner", async () => {
  const f = form({
    order: owner,
    kind: "return",
    item,
    ["qty-" + item]: "1",
    reason: "Too loose",
    owner: item,
  });
  const row = { id: item, quantity: 1, returns: [] };
  mocks.order.mockResolvedValueOnce({
    status: "delivered",
    order_items: [{ ...row, returns: [{ status: "approved" }] }],
  });
  expect((await requestReturn(f)).ok).toBe(false);
  expect(mocks.rpc).not.toHaveBeenCalled();
  mocks.order.mockResolvedValueOnce({
    status: "delivered",
    order_items: [row],
  });
  mocks.rpc.mockResolvedValue({ error: null });
  expect((await requestReturn(f)).ok).toBe(true);
  expect(mocks.rpc).toHaveBeenCalledWith(
    "request_returns",
    expect.objectContaining({
      owner_id: owner,
      items: [{ id: item, quantity: 1 }],
    }),
  );
});
it("only marks successful notifications sent and uses per-message idempotency", async () => {
  vi.stubEnv("RESEND_API_KEY", "mock");
  vi.stubEnv("EMAIL_FROM", "demo@example.invalid");
  mocks.rpc.mockResolvedValue({
    data: [owner, item].map((notice_id) => ({
      notice_id,
      recipient: "customer@example.invalid",
      body: "Ready",
    })),
  });
  mocks.send
    .mockResolvedValueOnce({ data: { id: "first" } })
    .mockResolvedValueOnce({ error: true });
  mocks.mark.mockResolvedValue({ error: null });
  expect(await deliverUpdates()).toEqual({ sent: 1, claimed: 2 });
  expect(mocks.send).toHaveBeenCalledWith(expect.anything(), {
    idempotencyKey: "account/" + owner,
  });
  expect(mocks.mark).toHaveBeenCalledTimes(1);
});
