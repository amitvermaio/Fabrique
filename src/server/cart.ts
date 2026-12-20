import { basket, type Basket, type Action } from "@/schemas/cart";
export class CartError extends Error {}
export type Stock = {
  id: string;
  product_id: string;
  stock: number;
  price: number;
  currency: string;
};
export function mergeBasket(account: Basket, guest: Basket) {
  const merge = (a: Record<string, number>, b: Record<string, number>) => {
    const result = { ...a };
    for (const [id, n] of Object.entries(b))
      result[id] = Math.min(99, (a[id] ?? 0) + n);
    return result;
  };
  return {
    quantities: merge(account.quantities, guest.quantities),
    later: merge(account.later, guest.later),
    saved: [...new Set([...account.saved, ...guest.saved])],
    code: account.code ?? guest.code,
    method: Object.keys(account.quantities).length
      ? account.method
      : guest.method,
  };
}
export function editBasket(
  input: Basket,
  a: Action,
  inventory: Stock[],
  published: Set<string>,
) {
  const b = structuredClone(input);
  const stock = new Map(inventory.map((v) => [v.id, v]));
  const q = b.quantities;
  let adjusted = false;
  b.saved = b.saved.filter((id) => published.has(id));
  for (const id of Object.keys(b.later)) if (!stock.has(id)) delete b.later[id];
  for (const id in q) {
    const count = Math.min(q[id], stock.get(id)?.stock ?? 0, 99);
    if (count !== q[id]) adjusted = true;
    if (count) q[id] = count;
    else {
      if (stock.has(id)) b.later[id] = Math.max(b.later[id] ?? 0, q[id]);
      delete q[id];
    }
  }
  function add(id: string, count = 1) {
    const limit = Math.min(99, stock.get(id)?.stock ?? 0);
    if ((q[id] ?? 0) + count > limit)
      throw new CartError(
        limit
          ? "Only " + limit + " available in this selection."
          : "This selection is sold out.",
      );
    q[id] = (q[id] ?? 0) + count;
  }
  switch (a.type) {
    case "reorder":
      for (const [id, quantity] of Object.entries(a.quantities))
        add(id, quantity);
      break;
    case "add":
      add(a.id);
      break;
    case "increase":
      if (q[a.id]) add(a.id);
      break;
    case "decrease":
      if (q[a.id] && --q[a.id] === 0) delete q[a.id];
      break;
    case "remove":
      delete q[a.id];
      break;
    case "later":
      if (q[a.id]) {
        b.later[a.id] = Math.min(99, (b.later[a.id] ?? 0) + q[a.id]);
        delete q[a.id];
      }
      break;
    case "restore":
      if (b.later[a.id]) {
        const available = (stock.get(a.id)?.stock ?? 0) - (q[a.id] ?? 0);
        const n = Math.min(available, 99 - (q[a.id] ?? 0), b.later[a.id]);
        if (n <= 0) throw new CartError("No more stock available.");
        add(a.id, n);
        b.later[a.id] -= n;
        if (!b.later[a.id]) delete b.later[a.id];
      }
      break;
    case "forget":
      delete b.later[a.id];
      break;
    case "favorite":
      if (a.save && !published.has(a.id))
        throw new CartError("Product unavailable.");
      b.saved = a.save
        ? [...new Set([...b.saved, a.id])]
        : b.saved.filter((x) => x !== a.id);
      break;
    case "move":
      if (
        !b.saved.includes(a.product) ||
        stock.get(a.id)?.product_id !== a.product
      )
        throw new CartError("Choose a size from your wishlist.");
      add(a.id);
      b.saved = b.saved.filter((id) => id !== a.product);
      break;
    case "shipping":
      b.method = a.method;
      break;
    case "coupon":
      if (a.code && b.code && b.code !== a.code)
        throw new CartError("Remove the current coupon first.");
      b.code = a.code;
      break;
  }
  if (!Object.keys(q).length) b.code = null;
  if (!basket.safeParse(b).success)
    throw new CartError("Your bag or wishlist is full. Remove a piece first.");
  return { basket: b, adjusted };
}
