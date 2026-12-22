import { describe, it, expect } from "vitest";
import { listing, listingHref, priceMinor } from "@/lib/listing";
import { filtersSchema, pinSchema } from "@/schemas/catalog";
import { contribution } from "@/schemas/community";
import { deliveryWindow } from "@/lib/delivery";
import type { Product } from "@/lib/catalog";

const variant = {
  id: "s",
  color: "Red",
  size: "S",
  stock: 0,
  price: 2050,
  currency: "INR",
  compare_at_price: null,
};
const product: Product = {
  name: "Shirt",
  brand: "Fabrique",
  id: "1",
  slug: "shirt",
  description: "Cotton",
  image: null,
  variants: [
    variant,
    { ...variant, id: "m", stock: 2, color: "Blue", size: "M", price: 3100 },
  ],
  rating: 4,
  reviewCount: 1,
  collections: [],
};
describe("catalog", () => {
  it("requires a single variant to satisfy the whole selection", () => {
    for (const f of [
      { size: "S", stock: "1" },
      { size: "M", color: "Red" },
      { max: "30.99", stock: "1" },
      { brand: "Other" },
      { rating: "5" },
    ]) {
      expect(listing([product], filtersSchema.parse(f)).total).toBe(0);
    }
    expect(
      listing(
        [product],
        filtersSchema.parse({
          min: "31",
          max: "31",
          rating: "4",
          brand: "Fabrique",
          stock: "1",
        }),
      ).items[0].variants[0].id,
    ).toBe("m");
    expect(priceMinor("19.9")).toBe(1990);
  });
  it("limits type and discount to the same qualifying product and variant", () => {
    const shirt = {
      ...product,
      type: "Shirts",
      variants: [
        variant,
        {
          ...variant,
          id: "discounted",
          price: 8000,
          compare_at_price: 10000,
          size: "M",
        },
      ],
    };
    const select = (raw: Record<string, string>) =>
      listing([shirt], filtersSchema.parse(raw));
    expect(
      select({ type: "Shirts", discount: "20" }).items[0].variants[0].id,
    ).toBe("discounted");
    expect(select({ type: "Polos", discount: "20" }).total).toBe(0);
    expect(select({ size: "S", discount: "1" }).total).toBe(0);
    expect(select({ type: "Shirts", discount: "30" }).total).toBe(0);
  });
  it("sorts before slicing and clamps pages", () => {
    const items = Array.from({ length: 14 }, (_, i) => ({
      ...product,
      id: String(i),
      variants: [{ ...variant, price: i }],
    }));
    expect(
      listing(
        items,
        filtersSchema.parse({ sort: "price-high", page: "100" }),
      ).items.map((p) => p.id),
    ).toEqual(["1", "0"]);
  });
  it("retains repeated facets and safely encodes search", () => {
    const f = filtersSchema.parse({
      q: "A & B",
      size: ["M", "S"],
      page: "-2",
      sort: "fake",
      max: "-4",
    });
    expect(listingHref("/search", f)).toBe("/search?q=A+%26+B&size=M&size=S");
  });
  it("validates delivery zones", () => {
    expect(pinSchema.safeParse("000000").success).toBe(false);
    expect(deliveryWindow("110001", 4, 7)).toEqual([4, 7]);
    expect(deliveryWindow("744101", 4, 7)).toEqual([6, 9]);
  });
  it("discards privileged fields and rejects blank submissions", () => {
    const row = {
      id: "aaabbbcc-1111-4111-8111-111111111111",
      kind: "review",
      body: "Good",
      rating: 4,
      name: "Amit",
    };
    expect(
      contribution.parse({ ...row, approved: true, verified_purchase: true }),
    ).toEqual(row);
    expect(contribution.safeParse({ ...row, body: " " }).success).toBe(false);
    expect(contribution.safeParse({ ...row, rating: 6 }).success).toBe(false);
  });
});
