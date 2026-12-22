import type { Filters } from "@/schemas/catalog";
import type { Product, Variant } from "./catalog";
export const pageSize = 12;
export function priceMinor(value: string) {
  const [whole, part = ""] = value.split(".");
  return Number(whole) * 100 + Number(part.padEnd(2, "0"));
}
type Choice = Pick<
  Variant,
  "size" | "color" | "price" | "compare_at_price" | "stock"
>;
export type FacetRow = Pick<Product, "brand" | "rating"> & {
  type?: string;
  variants: Choice[];
};

export function matchVariants<T extends Choice>(
  p: Omit<FacetRow, "variants"> & { variants: T[] },
  filters: Filters,
) {
  const { min, max, size, color, stock, brand, rating, type, discount } =
    filters;
  if (type.length && !type.includes(p.type ?? "")) return [];
  if (brand.length && !brand.includes(p.brand ?? "")) return [];
  if (rating && (p.rating ?? 0) < Number(rating)) return [];
  return p.variants.filter(
    (v) =>
      (!size.length || size.includes(v.size)) &&
      (!color.length || color.includes(v.color)) &&
      (!stock || v.stock > 0) &&
      (!min || v.price >= priceMinor(min)) &&
      (!max || v.price <= priceMinor(max)) &&
      (!discount ||
        (v.compare_at_price &&
          (discount === "1"
            ? v.price < v.compare_at_price
            : v.price * 100 <= v.compare_at_price * (100 - Number(discount))))),
  );
}

export function listing(
  items: (Product & { type?: string })[],
  filters: Filters,
) {
  const { sort } = filters;
  const hits = items.flatMap((p) => {
    const matches = matchVariants(p, filters);
    if (!matches.length) return [];
    if (sort.startsWith("price"))
      matches.sort((a, b) =>
        sort === "price-low" ? a.price - b.price : b.price - a.price,
      );
    return [
      {
        ...p,
        variants: [
          ...matches,
          ...p.variants.filter((v) => !matches.includes(v)),
        ],
      },
    ];
  });
  if (sort === "rating") hits.sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0));
  if (sort === "newest")
    hits.sort((a, b) => (b.created ?? "").localeCompare(a.created ?? ""));
  if (sort.startsWith("price"))
    hits.sort(
      (a, b) =>
        (a.variants[0].price - b.variants[0].price) *
        (sort === "price-low" ? 1 : -1),
    );
  const pages = Math.max(1, Math.ceil(hits.length / pageSize)),
    page = Math.min(pages, filters.page);
  return {
    total: hits.length,
    page,
    pages,
    items: hits.slice((page - 1) * pageSize, page * pageSize),
  };
}
export function listingHref(path: string, filters: Filters) {
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(filters)) {
    if (
      !val ||
      (key === "page" && val === 1) ||
      (key === "sort" && val === "featured")
    )
      continue;
    for (const value of Array.isArray(val) ? val : [val])
      params.append(key, String(value));
  }
  return params.size ? path + "?" + params : path;
}
