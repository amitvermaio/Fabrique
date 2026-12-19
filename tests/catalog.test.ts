import { describe, it, expect } from "vitest";
import { money, rankProducts, type Product } from "@/lib/catalog";
function item(id: string, rating: number | null): Product {
  return {
    id,
    name: id,
    slug: id,
    description: "",
    image: null,
    collections: [],
    reviewCount: rating ? 1 : 0,
    rating,
    variants: ["S", "M"].map((size) => ({
      id: id + size,
      price: 10000,
      currency: "INR",
      size,
      stock: 2,
      color: "Grey",
      compare_at_price: null,
    })),
  };
}
describe("homepage catalog", () => {
  const products = [item("a", null), item("b", 5), item("c", 4)];
  it("combines variants and ranks only sold products", () => {
    expect(
      rankProducts(
        products,
        new Map([
          ["aS", 5],
          ["aM", 4],
          ["bS", 8],
        ]),
      ),
    ).toEqual({ bySales: true, ids: ["a", "b"] });
  });
  it("uses rated items when no sales exist", () =>
    expect(rankProducts(products, new Map())).toEqual({
      bySales: false,
      ids: ["b", "c"],
    }));
  it("formats paise", () => {
    expect(money(249900, "INR")).toBe("₹2,499");
    expect(money(1250, "INR")).toBe("₹12.50");
  });
});
