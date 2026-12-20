import { describe, expect, it, vi } from "vitest";
import { filters, params, sqlFilters, command } from "@/schemas/admin";
import { csvRow, sorting, rollup } from "@/lib/admin";
import { changeOrders } from "@/server/actions/owner";
const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  send: vi.fn(),
  rpc: vi.fn(),
}));
vi.mock("@/server/queries/settings", () => ({ adminSession: mocks.session }));
vi.mock("@/server/accountMail", () => ({ deliverUpdates: mocks.send }));
vi.mock("@/server/stripe", () => ({ testStripe: vi.fn() }));
vi.mock("@/lib/supabase/admin", () => ({ serviceClient: vi.fn() }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), updateTag: vi.fn() }));
const ids = ["ac112233-2222-4333-8444-555555555555"];
describe("owner reporting", () => {
  it("preserves valid filters and converts prices exactly", () => {
    const f = filters.parse({
      q: "  É & A ",
      min: "44.03",
      max: "-10",
      from: "2026-02-30",
      sort: "highest",
      page: -4,
    });
    expect(sqlFilters(f)).toMatchObject({
      min: 4403,
      max: undefined,
      from: undefined,
    });
    expect(new URLSearchParams(params(f)).get("q")).toBe("É & A");
    expect(f.page).toBe(1);
    expect(sorting(f.sort)).toEqual({ column: "total", ascending: false });
  });
  it("quotes newlines, neutralizes spreadsheet formulas and escapes quotes", () => {
    expect(csvRow([" =SUM(5)", 'a,"b"\nc', null])).toBe(
      '"\' =SUM(5)","a,""b""\nc",""\r\n',
    );
  });
  it("uses paid orders for AOV and attempts for conversion", () => {
    const data = {
      daily: [],
      captured: 0,
      converted: 0,
      attempts: 0,
      lowCount: 0,
      customers: 0,
      low: [],
      top: [],
    };
    expect(rollup(data)).toMatchObject({ average: 0, conversion: "—" });
    expect(
      rollup({
        ...data,
        daily: [{ day: "2026-12-20", orders: 5, revenue: 501 }],
        captured: 2,
        converted: 2,
        attempts: 4,
      }),
    ).toEqual({ average: 251, conversion: "50.0%", revenue: 501, orders: 5 });
  });
});
describe("owner actions", () => {
  it("rejects unsafe links, duplicate ids and payment overrides", () => {
    for (const input of [
      { operation: "tracking", tracking: "1", url: "javascript:alert(1)" },
      { operation: "paid" },
      { operation: "note", note: " " },
      { operation: "cancelled", ids: [...ids, ...ids] },
    ])
      expect(command.safeParse({ ids, ...input }).success).toBe(false);
  });
  it("checks role on every call and sends only after successful commit", async () => {
    const input = { operation: "shipped", ids } as const;
    mocks.session
      .mockResolvedValueOnce(null)
      .mockResolvedValue({ rpc: mocks.rpc });
    expect((await changeOrders(input)).ok).toBe(false);
    expect(mocks.rpc).not.toHaveBeenCalled();
    mocks.rpc
      .mockResolvedValueOnce({ error: { message: "Tracking required" } })
      .mockResolvedValueOnce({ error: null });
    expect((await changeOrders(input)).ok).toBe(false);
    expect(mocks.send).not.toHaveBeenCalled();
    mocks.send.mockRejectedValueOnce(Error());
    expect(await changeOrders(input)).toMatchObject({
      ok: true,
      data: expect.stringContaining("queued"),
    });
    expect(mocks.send).toHaveBeenCalledWith(ids);
    expect(mocks.session).toHaveBeenCalledTimes(3);
  });
});
