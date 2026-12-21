vi.mock("@/server/rateLimit", () => ({
  permit: async () => true,
  slowDown: "Wait",
}));
vi.mock("@/server/queries/admin", () => ({ isBlocked: async () => false }));
import { vi, it, expect, beforeEach } from "vitest";
import { shopping } from "@/server/actions/shopping";
vi.mock("@/server/queries/orders", () => ({
  purchasedGuestBag: async () => false,
}));
import { emptyBasket, type RequestData } from "@/schemas/cart";

const { rpc, user, variant } = vi.hoisted(() => ({
  rpc: vi.fn(),
  user: "aaaa1111-2222-4333-8444-aaaaaaaaaaaa",
  variant: "aaaa1111-2222-4333-8444-bbbbbbbbbbbb",
}));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/server", () => ({
  serverClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: user } } }) },
  }),
}));
vi.mock("@/lib/supabase/admin", () => ({ serviceClient: () => ({ rpc }) }));
vi.mock("@/server/queries/publicClient", () => ({
  publicClient: () => ({
    from: () => ({
      select: () => ({
        in: () => ({
          data: [{ id: variant, price: 100000, currency: "INR", stock: 5 }],
        }),
      }),
    }),
  }),
}));
vi.mock("@/server/queries/product", () => ({
  shippingMethods: async () => [
    { code: "standard", price: 9900, currency: "INR", free_from: 199900 },
  ],
}));
const request: RequestData = {
  viewer: null,
  guest: { ...emptyBasket(), quantities: { [variant]: 2 } },
  token: "11111111-1111-4111-8111-111111111111",
  action: { type: "refresh" },
};
const account = {
  ...emptyBasket(),
  quantities: { [variant]: 1 },
  merged: false,
  revision: 1,
};
beforeEach(() => {
  rpc.mockReset();
});
it("retries a simultaneous change and merges only once", async () => {
  rpc
    .mockResolvedValueOnce({ data: account })
    .mockResolvedValueOnce({ data: false })
    .mockResolvedValueOnce({
      data: { ...account, revision: 2, quantities: { [variant]: 2 } },
    })
    .mockResolvedValueOnce({ data: true });
  expect(await shopping(request)).toMatchObject({
    ok: true,
    data: {
      viewer: user,
      basket: { quantities: { [variant]: 4 } },
      quote: { total: 400000 },
    },
  });
  expect(rpc).toHaveBeenLastCalledWith(
    "write_shopping",
    expect.objectContaining({
      expected: 2,
      owner_id: user,
      merge_token: request.token,
    }),
  );
});
it("a replay after a lost response only reads the current account", async () => {
  rpc.mockResolvedValueOnce({ data: { ...account, merged: true } });
  expect(await shopping(request)).toMatchObject({
    ok: true,
    data: { basket: { quantities: { [variant]: 1 } } },
  });
  expect(rpc).toHaveBeenCalledTimes(1);
});
it("cannot write across a session change", async () => {
  expect(
    (await shopping({ ...request, action: { type: "remove", id: variant } }))
      .ok,
  ).toBe(false);
  expect(rpc).not.toHaveBeenCalled();
});
