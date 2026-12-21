import type { Product } from "./catalog";
export function suggestions(
  products: Product[],
  recent: string[],
  saved: string[],
) {
  const signals = new Set([...recent, ...saved]);
  const picks = products.filter((p) => signals.has(p.id));
  return products
    .filter((p) => !signals.has(p.id) && p.variants.some((v) => v.stock > 0))
    .map((p) => {
      let score = 0;
      for (const item of picks) {
        const affinity =
          (item.category?.slug && item.category.slug === p.category?.slug
            ? 4
            : 0) +
          (item.collections.some((c) => p.collections.includes(c)) ? 2 : 0) +
          (item.brand &&
          item.brand === p.brand &&
          item.category?.slug === p.category?.slug
            ? 1
            : 0);
        score += affinity * (saved.includes(item.id) ? 3 : 1);
      }
      return { p, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || (b.p.rating ?? 0) - (a.p.rating ?? 0))
    .slice(0, 8)
    .map((x) => x.p);
}
export function coPurchases(
  products: Product[],
  pairs: { product_id: string; together: number; buyers: number }[],
) {
  const rows = pairs.flatMap((pair) => {
    const p = products.find(
      (item) =>
        item.id === pair.product_id && item.variants.some((v) => v.stock > 0),
    );
    return p ? [{ p, ...pair }] : [];
  });
  const frequent = rows
    .filter((x) => x.together >= 2)
    .sort((a, b) => b.together - a.together)
    .slice(0, 4)
    .map((x) => x.p);
  const also = rows
    .filter((x) => !frequent.includes(x.p) && (x.buyers || x.together))
    .sort((a, b) => b.buyers - a.buyers || b.together - a.together)
    .slice(0, 8)
    .map((x) => x.p);
  return { frequent, also };
}
export function compareIds(ids: string[], id: string) {
  return ids.includes(id)
    ? ids.filter((x) => x !== id)
    : [...ids, id].slice(0, 4);
}
export function urgency(stock: number) {
  return stock > 0 && stock <= 3 ? "Only " + stock + " left" : null;
}
