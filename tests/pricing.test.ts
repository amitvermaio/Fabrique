import { describe, it, expect } from "vitest";
import { priceCart, type Rate, type Offer } from "@/server/pricing";
import { settings } from "@/schemas/pricing";
import { basket, emptyBasket, request } from "@/schemas/cart";
import { editBasket, mergeBasket } from "@/server/cart";

const id = "aaabbbcc-1111-4111-8111-111111111111",
  product = "aaaaaaab-1111-4111-8111-111111111111";
const standard: Rate = {
  name: "Standard",
  code: "standard",
  price: 9900,
  free_from: 199900,
  currency: "INR",
};
const express = { ...standard, code: "express", price: 19900, free_from: null };
const line = {
  id,
  product_id: product,
  price: 199900,
  currency: "INR",
  quantity: 1,
  stock: 5,
};
const welcome: Offer = {
  minimum: 99900,
  percent_off: 10,
  amount_off: null,
  currency: "INR",
  max_discount: 30000,
  active: true,
  starts_at: "2026-01-01T00:00:00Z",
  ends_at: null,
  total_count: 0,
  customer_count: 0,
  usage_limit: null,
  per_customer_limit: 1,
};
const now = Date.parse(welcome.starts_at);
const quote = (price: number, overrides: Partial<Offer> = {}) =>
  priceCart([{ ...line, price }], standard, { ...welcome, ...overrides }, now);
describe("server pricing", () => {
  it("extracts included tax after discounts without taxing shipping or adding to the amount", () => {
    const priced = priceCart(
      [{ ...line, price: 105000 }],
      { ...standard, tax_bps: 500 },
      welcome,
      now,
    );
    expect(priced).toMatchObject({
      includedTax: 4500,
      discount: 10500,
      shipping: 9900,
      total: 104400,
      tax: 0,
    });
  });
  it("charges nothing for an empty bag", () =>
    expect(priceCart([], standard)).toMatchObject({
      shipping: 0,
      total: 0,
      subtotal: 0,
      tax: 0,
    }));
  it("applies the exact standard threshold and keeps express payable", () => {
    expect(priceCart([line], standard)).toMatchObject({
      shipping: 0,
      total: 199900,
      remaining: 0,
    });
    expect(priceCart([{ ...line, price: 199899 }], standard)).toMatchObject({
      shipping: 9900,
      remaining: 1,
    });
    expect(priceCart([line], express)).toMatchObject({
      shipping: 19900,
      total: 219800,
      remaining: null,
    });
  });
  it("qualifies after discount, respects min spend and floors fractional paise", () => {
    expect(quote(199900)).toMatchObject({
      subtotal: 199900,
      discount: 19990,
      remaining: 19990,
      shipping: 9900,
      tax: 0,
      total: 189810,
    });
    expect(quote(99900).discount).toBe(9990);
    expect(quote(99909).discount).toBe(9990);
    expect(quote(99899).discount).toBe(0);
    expect(quote(222111).remaining).toBe(0);
  });
  it("caps percentage offers and never discounts below zero", () => {
    expect(quote(499800)).toMatchObject({ discount: 30000, total: 469800 });
    expect(
      quote(499800, { percent_off: 20, max_discount: 75000 }).discount,
    ).toBe(75000);
    expect(quote(199900, { amount_off: 20000, percent_off: null }).total).toBe(
      189800,
    );
    expect(
      quote(199900, { amount_off: 700000, percent_off: null }),
    ).toMatchObject({ discount: 199900, total: 9900 });
  });
  it.each([
    { active: false },
    { currency: "EUR" },
    { percent_off: 71 },
    { starts_at: "2027-01-01" },
    { ends_at: welcome.starts_at },
    { total_count: 3, usage_limit: 3 },
    { customer_count: 1 },
    { amount_off: 100 },
  ])("rejects unavailable or invalid coupons %o", (bad) => {
    const q = quote(200000, bad);
    expect(q.couponError).toBeTruthy();
    expect(q.discount).toBe(0);
  });
  it("sums varied lines and uses configurable limits", () => {
    expect(
      priceCart(
        [
          { ...line, quantity: 2 },
          { ...line, price: 101 },
        ],
        { ...standard, price: 1000, free_from: 500000 },
        { ...welcome, customer_count: 1, per_customer_limit: 2 },
        now,
      ),
    ).toMatchObject({
      lineTotals: [399800, 101],
      subtotal: 399901,
      discount: 30000,
      shipping: 1000,
      total: 370901,
    });
  });
  it.each([
    { price: 1.1 },
    { price: -1 },
    { quantity: 6 },
    { quantity: 0 },
    { currency: "USD" },
    { quantity: 2, price: 2147483647 },
  ])("rejects malformed or unavailable lines %o", (bad) =>
    expect(() => priceCart([{ ...line, ...bad }], standard)).toThrow(),
  );
  it("validates admin settings and converts rupees exactly", () => {
    expect(
      settings.parse({
        kind: "rate",
        code: "standard",
        price: "99.09",
        free_from: "1999",
      }),
    ).toMatchObject({ price: 9909, free_from: 199900 });
    expect(
      settings.safeParse({ kind: "rate", code: "express", price: "0" }).success,
    ).toBe(false);
    const coupon = {
      kind: "coupon",
      code: "summer",
      percent_off: "70",
      amount_off: "",
      max_discount: "500",
      minimum: "0",
      ends_at: "",
      usage_limit: "",
      per_customer_limit: "1",
    };
    expect(settings.parse(coupon)).toMatchObject({
      code: "SUMMER",
      max_discount: 50000,
      usage_limit: null,
    });
    expect(settings.safeParse({ ...coupon, percent_off: "71" }).success).toBe(
      false,
    );
  });
});
describe("shopping state", () => {
  const base = { ...emptyBasket(), saved: [product], quantities: { [id]: 3 } };
  const visible = new Set([product]);
  it("merges duplicate quantities and wishlist once, then clamps to live stock", () => {
    const combined = mergeBasket(base, base);
    expect(combined.saved).toEqual([product]);
    expect(
      editBasket(combined, { type: "refresh" }, [line], visible),
    ).toMatchObject({ adjusted: true, basket: { quantities: { [id]: 5 } } });
  });
  it("saves the selected variant and restores it without losing quantity", () => {
    const saved = editBasket(
      base,
      { type: "later", id },
      [line],
      visible,
    ).basket;
    expect(saved.quantities).toEqual({});
    expect(
      editBasket(saved, { type: "restore", id }, [line], visible).basket,
    ).toEqual(base);
  });
  it("never loses a wishlist item on insufficient stock", () => {
    expect(() =>
      editBasket(
        base,
        { type: "move", product, id },
        [{ ...line, stock: 3 }],
        visible,
      ),
    ).toThrow();
    expect(base.saved).toEqual([product]);
    expect(
      editBasket(base, { type: "move", product, id }, [line], visible).basket,
    ).toMatchObject({ saved: [], quantities: { [id]: 4 } });
  });
  it("strips client prices and refuses stacking", () => {
    expect(basket.parse({ ...base, price: 1 })).toEqual(base);
    expect(() =>
      editBasket(
        { ...base, code: "WELCOME10" },
        { type: "coupon", code: "FLAT200" },
        [line],
        visible,
      ),
    ).toThrow();
    expect(
      request.safeParse({
        viewer: null,
        action: { type: "coupon", code: "welcome10,flat200" },
        token: id,
        guest: base,
      }).success,
    ).toBe(false);
  });
});
