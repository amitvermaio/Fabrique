import { expect, it, vi } from "vitest";
import { coPurchases, compareIds, suggestions, urgency } from "@/lib/discovery";
import { deliveryDate } from "@/lib/delivery";
import type { Product } from "@/lib/catalog";
import { marketMessage } from "@/server/marketMail";
import { contact } from "@/schemas/contact";
const promo = vi.hoisted(() => vi.fn());
vi.mock("server-only", () => ({}));
vi.mock("@/server/queries/promotion", () => ({ promotion: promo }));
function piece(id: string, category = "men", stock = 3): Product {
  return {
    id,
    slug: id,
    name: id,
    category: { slug: category, name: category },
    collections: [],
    rating: 4,
    reviewCount: 3,
    image: null,
    description: "",
    variants: [
      {
        id,
        stock,
        price: 900,
        currency: "INR",
        compare_at_price: null,
        size: "L",
        color: "Black",
      },
    ],
  };
}
const products = [
  piece("a"),
  piece("b"),
  piece("c", "kids"),
  piece("d", "kids"),
  piece("e", "kids", 0),
];
it("weights wishlist signals, excludes seen and unavailable products and leaves cold starts empty", () => {
  expect(suggestions(products, [], [])).toEqual([]);
  expect(suggestions(products, ["a"], ["c"]).map((p) => p.id)).toEqual([
    "d",
    "b",
  ]);
});
it("uses distinct purchase signals without repeating or inventing pairings", () => {
  expect(coPurchases(products, [])).toEqual({ frequent: [], also: [] });
  const { frequent, also } = coPurchases(products, [
    { product_id: "a", together: 2, buyers: 3 },
    { product_id: "b", together: 0, buyers: 2 },
    { product_id: "e", together: 5, buyers: 3 },
  ]);
  expect(frequent.map((p) => p.id)).toEqual(["a"]);
  expect(also.map((p) => p.id)).toEqual(["b"]);
});
it("caps selection and removes a selected item", () => {
  const full = ["a", "b", "c", "d"];
  expect(compareIds(full, "e")).toEqual(full);
  expect(compareIds(full, "b")).toEqual(["a", "c", "d"]);
  expect(urgency(3)).toBe("Only 3 left");
  expect(urgency(4)).toBeNull();
  expect(urgency(0)).toBeNull();
});
it("counts Indian weekdays across a weekend and year boundary", () => {
  expect(deliveryDate(1, 2, new Date("2026-12-31T19:00:00Z"))).toMatch(
    /4 Jan.*5 Jan/,
  );
});
it("shows a welcome code only if the configured coupon is available", async () => {
  const row = {
    kind: "welcome",
    reference_id: "sample",
    recipient: "sample@example.invalid",
    mid: "one",
    stage: "",
  };
  promo.mockResolvedValueOnce({
    active: true,
    starts_at: "2025-01-01",
    customer_count: 0,
    per_customer_limit: 1,
    percent_off: 10,
    minimum: 99900,
    max_discount: 30000,
    currency: "INR",
    code: "WELCOME10",
  });
  const mail = await marketMessage(row, "https://example.invalid");
  expect(mail.text).toContain("WELCOME10");
  expect(mail.text).toContain("/unsubscribe?token=sample");
  promo.mockResolvedValueOnce(null);
  expect(
    (await marketMessage(row, "https://example.invalid")).text,
  ).not.toContain("WELCOME10");
  expect(
    (await marketMessage({ ...row, kind: "cart" }, "https://example.invalid"))
      .text,
  ).toContain("/account/notifications");
});
it("validates customer messages and ignores bot submissions", () => {
  const message = {
    name: "Sam",
    email: "sam@example.invalid",
    body: "Where is my order?",
    website: "",
  };
  expect(contact.safeParse(message).success).toBe(true);
  expect(contact.safeParse({ ...message, website: "spam" }).success).toBe(
    false,
  );
});
