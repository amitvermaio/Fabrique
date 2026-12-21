"use server";
import { permit, slowDown } from "@/server/rateLimit";
import { isBlocked } from "@/server/queries/admin";
import { serverClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/admin";
import { publicClient } from "@/server/queries/publicClient";
import { shippingMethods } from "@/server/queries/product";
import { CartError, editBasket, mergeBasket } from "@/server/cart";
import { purchasedGuestBag } from "@/server/queries/orders";
import { promotion } from "@/server/queries/promotion";
import { priceCart, type Quote, type Rate } from "@/server/pricing";
import {
  request,
  snapshot,
  emptyBasket,
  type RequestData,
  type Basket,
} from "@/schemas/cart";

export type ShoppingData = {
  basket: Basket;
  viewer: string | null;
  rates: Rate[];
  quote: Quote | null;
  stock: Record<string, number>;
  notice: string | null;
};
type Result = { ok: true; data: ShoppingData } | { ok: false; error: string };

async function calculate(
  base: Basket,
  input: RequestData,
  viewer: string | null,
  email?: string,
): Promise<ShoppingData> {
  const db = publicClient();
  const a = input.action;
  const variants = [
    ...new Set([
      ...Object.keys(base.quantities),
      ...Object.keys(base.later),
      ...(a.type === "reorder" ? Object.keys(a.quantities) : []),
      ...("id" in a && a.type !== "favorite" ? [a.id] : []),
    ]),
  ];
  const favorites = [
    ...new Set([...base.saved, ...(a.type === "favorite" ? [a.id] : [])]),
  ];
  const [inventory, visible, methods] = await Promise.all([
    variants.length
      ? db
          .from("product_variants")
          .select("id,product_id,stock,currency,price")
          .in("id", variants)
      : { data: [], error: null },
    favorites.length
      ? db
          .from("products")
          .select("id")
          .in("id", favorites)
          .eq("published", true)
      : { data: [], error: null },
    variants.length ? shippingMethods() : [],
  ]);
  if (inventory.error || visible.error) throw Error("Catalog unavailable");
  const { basket, adjusted } = editBasket(
    base,
    a,
    inventory.data,
    new Set(visible.data.map((p) => p.id)),
  );
  const entries = Object.entries(basket.quantities);
  const lines = entries.map(([id, quantity]) => ({
    ...inventory.data.find((v) => v.id === id)!,
    quantity,
  }));
  const rates = methods.filter(
    (m) =>
      ["standard", "express"].includes(m.code) &&
      (!lines.length || m.currency === lines[0].currency),
  );
  const rate = rates.find((r) => r.code === basket.method);
  if (!rate && a.type === "shipping")
    throw new CartError("Shipping method unavailable.");
  const selected = rate ?? rates[0];
  if (selected)
    basket.method = selected.code === "express" ? "express" : "standard";
  const offer = basket.code
    ? await promotion(basket.code, viewer ?? undefined, email)
    : undefined;
  const now = Date.now();
  const quote =
    lines.length && selected ? priceCart(lines, selected, offer, now) : null;
  if (quote?.couponError) basket.code = null;
  const notice =
    quote?.couponError ??
    (adjusted ? "Quantities updated to match available stock." : null);
  return {
    basket,
    viewer,
    quote,
    rates: quote
      ? rates.map((r) => ({
          ...r,
          price: priceCart(lines, r, offer, now).shipping,
        }))
      : rates,
    notice,
    stock: Object.fromEntries(inventory.data.map((v) => [v.id, v.stock])),
  };
}

export async function shopping(raw: RequestData): Promise<Result> {
  const parsed = request.safeParse(raw);
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0].message };
  const input = parsed.data;
  if (
    (input.action.type === "coupon" ? input.action.code : input.guest?.code) &&
    !(await permit("coupon"))
  )
    return { ok: false, error: slowDown };
  try {
    const client = await serverClient();
    const {
      data: { user },
      error,
    } = await client.auth.getUser();
    if (error && error.name !== "AuthSessionMissingError") throw error;
    if (input.guest && (await purchasedGuestBag(input.token))) {
      input.guest.quantities = {};
      input.guest.code = null;
    }
    if (input.action.type !== "refresh" && input.viewer !== (user?.id ?? null))
      throw new CartError("Your session changed. Refresh the page and retry.");
    if (!user)
      return {
        ok: true,
        data: await calculate(input.guest ?? emptyBasket(), input, null),
      };
    const db = serviceClient();
    if (await isBlocked(client, user.id))
      throw new CartError("Account blocked.");
    const owner_id = user.id;
    const merge_token = input.token;
    for (let attempt = 0; attempt < 3; attempt++) {
      const read = await db.rpc("read_shopping", { owner_id, merge_token });
      if (read.error) throw read.error;
      const { revision, merged, ...current } = snapshot.parse(read.data);
      const merging = !!input.guest && !merged;
      const base =
        input.guest && merging ? mergeBasket(current, input.guest) : current;
      const data = await calculate(
        base,
        merged ? { ...input, action: { type: "refresh" } } : input,
        owner_id,
        user.email,
      );
      if (
        merged ||
        (!merging && JSON.stringify(current) === JSON.stringify(data.basket))
      )
        return { ok: true, data };
      const write = await db.rpc("write_shopping", {
        owner_id,
        merge_token,
        expected: revision,
        snapshot: data.basket,
      });
      if (write.error) throw write.error;
      if (write.data) return { ok: true, data };
    }
    throw new CartError("Cart updated elsewhere. Please retry.");
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof CartError
          ? error.message
          : "Could not sync your shopping bag. Please retry.",
    };
  }
}
