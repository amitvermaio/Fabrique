import type { Basket } from "@/schemas/cart";
export function emptyBasket(): Basket {
  return {
    quantities: {},
    later: {},
    saved: [],
    method: "standard",
    code: null,
  };
}
