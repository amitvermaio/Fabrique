import { it, describe, expect } from "vitest";
import { PDFDocument } from "pdf-lib";
import { invoice } from "@/server/invoice";
import { accountEdit, requestSchema, trackingLink } from "@/schemas/account";
import { canInvoice, destination } from "@/lib/order";
import { editBasket } from "@/server/cart";
import { emptyBasket } from "@/schemas/cart";

const id = "ac112233-2222-4333-8444-555555555555",
  second = "ac112233-2222-4333-8444-555555555556";
describe("customer controls", () => {
  it("never accepts profile privilege updates", () => {
    expect(
      accountEdit.parse({
        action: "profile",
        full_name: "  A. Verma ",
        role: "admin",
      }),
    ).toEqual({ action: "profile", full_name: "A. Verma" });
    expect(
      accountEdit.safeParse({
        action: "password",
        current: "previous",
        password: "different",
        confirm: "mismatch",
      }).success,
    ).toBe(false);
    expect(
      accountEdit.parse({ action: "preferences", return_alerts: "on" }),
    ).toEqual({
      action: "preferences",
      return_alerts: true,
      stock_alerts: false,
      cart_alerts: false,
      delivery_alerts: false,
    });
  });
  it("requires a selection and bounds return quantities and attachments", () => {
    const row = {
      order: id,
      kind: "refund",
      reason: "Too small",
      items: [{ id, quantity: "1" }],
      photos: [],
    };
    expect(requestSchema.parse(row).items[0].quantity).toBe(1);
    for (const items of [
      [],
      [...row.items, ...row.items],
      [{ id, quantity: 100 }],
      [{ id, quantity: -1 }],
    ])
      expect(requestSchema.safeParse({ ...row, items }).success).toBe(false);
    expect(
      requestSchema.safeParse({
        ...row,
        photos: [new File(["x"], "note.txt", { type: "text/plain" })],
      }).success,
    ).toBe(false);
  });
  it("accepts HTTPS tracking URLs only", () => {
    expect(
      trackingLink.safeParse("https://example.invalid/tracking").success,
    ).toBe(true);
    expect(trackingLink.safeParse("javascript:alert(1)").success).toBe(false);
  });
  it("reorders only when the entire selection fits", () => {
    const b = { ...emptyBasket(), quantities: { [id]: 1 } };
    const v = { id, product_id: id, price: 20000, currency: "INR", stock: 4 };
    const a = {
      type: "reorder" as const,
      quantities: { [id]: 2, [second]: 2 },
    };
    expect(() => editBasket(b, a, [v], new Set())).toThrow();
    expect(b.quantities[id]).toBe(1);
    expect(
      editBasket(b, a, [v, { ...v, id: second }], new Set()).basket.quantities,
    ).toEqual({ [id]: 3, [second]: 2 });
  });
  it("restricts invoices to captured payments", () => {
    expect(canInvoice({ payments: [{ status: "failed", refunds: [] }] })).toBe(
      false,
    );
    expect(
      canInvoice({ payments: [{ status: "succeeded", refunds: [] }] }),
    ).toBe(true);
    expect(
      destination({ recipient: "A. Verma", phone: "private", city: "Delhi" }),
    ).toBe("A. Verma, Delhi");
  });
  it("generates a readable multipage PDF with item snapshots", async () => {
    const data = await invoice({
      id,
      created_at: "2026-12-20T02:30:00Z",
      currency: "INR",
      shipping_address: { recipient: "A. Verma", city: "Pune" },
      subtotal: 100000,
      total: 100000,
      discount: 0,
      shipping: 0,
      tax: 0,
      order_items: Array.from({ length: 50 }, () => ({
        product_name: "Cotton oxford · Café",
        size: "M",
        color: "Blue",
        quantity: 1,
        price: 2000,
      })),
    });
    const pdf = await PDFDocument.load(data);
    expect(pdf.getPageCount()).toBeGreaterThan(1);
    expect(pdf.getTitle()).toContain(id);
  });
});
