import type { Database } from "@/types/database";
type Tables = Database["public"]["Tables"];
export type Variant = Pick<
  Tables["product_variants"]["Row"],
  "id" | "color" | "size" | "stock" | "price" | "currency" | "compare_at_price"
>;
export type Product = {
  id: string;
  name: string;
  slug: string;
  model?: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  brand?: string;
  created?: string;
  category?: { name: string; slug: string };
  images?: string[];
  description: string;
  image: string | null;
  demoPhoto?: { sheet: string; index: number };
  variants: Variant[];
  rating: number | null;
  reviewCount: number;
  collections: string[];
};
const formats = new Map<string, Intl.NumberFormat>();
export function money(minor: number, currency: string) {
  const formatter =
    formats.get(currency) ??
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency,
    });
  formats.set(currency, formatter);
  const digits = formatter.resolvedOptions().maximumFractionDigits ?? 2;
  return formatter.format(minor / 10 ** digits).replace(/\.00$/, "");
}
export function rankProducts(products: Product[], sold: Map<string, number>) {
  const scores = products.map((product) => ({
    product,
    count: product.variants.reduce((n, v) => n + (sold.get(v.id) ?? 0), 0),
  }));
  const sales = scores
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count);
  return {
    bySales: sales.length > 0,
    ids: (sales.length
      ? sales
      : scores
          .filter((x) => x.product.rating !== null)
          .sort(
            (a, b) =>
              (b.product.rating ?? 0) - (a.product.rating ?? 0) ||
              b.product.reviewCount - a.product.reviewCount,
          )
    ).map((x) => x.product.id),
  };
}
export const sizeOrder = [
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "4Y",
  "6Y",
  "8Y",
  "10Y",
];
