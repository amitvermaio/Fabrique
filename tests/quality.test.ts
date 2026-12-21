import { it, expect, vi } from "vitest";
import { stripeBody } from "@/server/stripeBody";
import { permit } from "@/server/rateLimit";
import { GET } from "@/app/api/search/route";
const { rpc, headers } = vi.hoisted(() => ({
  rpc: vi.fn(),
  headers: new Headers(),
}));
vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({ headers: async () => headers }));
vi.mock("@/lib/supabase/admin", () => ({ serviceClient: () => ({ rpc }) }));
vi.mock("@/server/queries/matches", () => ({ matches: vi.fn() }));
it("checks webhook media, presence of signatures, actual bytes and raw whitespace", async () => {
  const req = (body: string, headers: Record<string, string> = {}) =>
    new Request("https://example.invalid", {
      method: "POST",
      headers: {
        "stripe-signature": "fixture",
        "content-type": "application/json",
        ...headers,
      },
      body,
    });
  expect(await stripeBody(req("{}", { "stripe-signature": "" }))).toBe(400);
  expect(await stripeBody(req("{}", { "content-type": "text/html" }))).toBe(
    415,
  );
  expect(await stripeBody(req("€".repeat(350000)))).toBe(413);
  expect(await stripeBody(req("{}", { "content-length": "2000000" }))).toBe(
    413,
  );
  expect(await stripeBody(req(" { } "))).toEqual({
    raw: " { } ",
    signature: "fixture",
  });
});
it("ignores spoofed forwarding, separates scopes, fails closed and signals retry", async () => {
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "fixture");
  vi.stubEnv("TRUSTED_IP_HEADER", "");
  try {
    rpc.mockReturnValue({
      abortSignal: async () => ({ data: true, error: null }),
    });
    await permit("auth");
    headers.set("x-forwarded-for", "192.0.2.1");
    await permit("auth");
    await permit("coupon");
    vi.stubEnv("TRUSTED_IP_HEADER", "x-forwarded-for");
    await permit("auth");
    const keys = rpc.mock.calls.map(([, arg]) => arg.bucket_key);
    expect(keys[0]).toEqual(keys[1]);
    expect(new Set(keys).size).toBe(3);
    expect(keys[3]).toMatch(/^[0-9a-f]{64}$/);
    rpc.mockReturnValue({
      abortSignal: async () => ({ data: null, error: {} }),
    });
    const result = await GET(
      new Request("https://example.invalid/api/search?q=linen"),
    );
    expect(result.status).toBe(429);
    expect(result.headers.get("Retry-After")).toBe("60");
  } finally {
    vi.unstubAllEnvs();
  }
});
