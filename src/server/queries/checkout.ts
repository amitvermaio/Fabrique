import { isBlocked } from "./admin";
import "server-only";
import { serverClient } from "@/lib/supabase/server";
import { serviceClient } from "@/lib/supabase/admin";
import { snapshot } from "@/schemas/cart";
import type { Selection } from "@/schemas/checkout";
import { priceCart } from "@/server/pricing";
import { CartError } from "@/server/cart";
import { shippingMethods } from "./product";
import { publicClient } from "./publicClient";
import { promotion } from "./promotion";
export async function identity() {
  const db = await serverClient();
  const {
    data: { user },
    error,
  } = await db.auth.getUser();
  if (error && error.name !== "AuthSessionMissingError")
    throw Error("Session unavailable");
  if (user && (await isBlocked(db, user.id))) throw Error("Account blocked");
  return { db, user };
}
export async function checkoutProfile() {
  const { db, user } = await identity();
  const addresses = user
    ? await db
        .from("addresses")
        .select(
          "id,recipient,line1,line2,city,region,country,postal_code,phone",
        )
        .eq("user_id", user.id)
        .eq("country", "IN")
        .order("is_default", { ascending: false })
    : { data: [], error: null };
  if (addresses.error) throw addresses.error;
  return {
    viewer: user?.id ?? null,
    email: user?.email ?? "",
    addresses: addresses.data,
  };
}
export type Profile = Awaited<ReturnType<typeof checkoutProfile>>;
export async function checkoutQuote(
  s: Selection,
  owner?: string,
  email?: string,
) {
  const ids = Object.keys(s.quantities);
  if (owner && !s.direct) {
    const read = await serviceClient().rpc("read_shopping", {
      owner_id: owner,
      merge_token: crypto.randomUUID(),
    });
    if (read.error) throw read.error;
    const { quantities } = snapshot.parse(read.data);
    if (
      ids.length !== Object.keys(quantities).length ||
      ids.some((id) => s.quantities[id] !== quantities[id])
    )
      throw new CartError(
        "Your cart changed. Return to your cart to refresh it.",
      );
  }
  const [rows, rates, offer] = await Promise.all([
    publicClient()
      .from("product_variants")
      .select("id,size,color,stock,price,currency,products!inner(name,slug)")
      .in("id", ids),
    shippingMethods(),
    s.code ? promotion(s.code, owner, email) : undefined,
  ]);
  if (rows.error) throw rows.error;
  const lines = rows.data.map((r) => ({ ...r, quantity: s.quantities[r.id] }));
  if (lines.length !== ids.length || lines.some((l) => l.stock < l.quantity))
    throw new CartError(
      "A piece is unavailable. Check your bag before continuing.",
    );
  const available = rates.filter(
    (r) => ["standard", "express"].includes(r.code) && r.currency === "INR",
  );
  const rate = available.find((r) => r.code === s.method);
  if (!rate) throw new CartError("That delivery option is unavailable.");
  const now = Date.now();
  const quote = priceCart(lines, rate, offer, now);
  return {
    lines,
    quote,
    rates: available.map((r) => ({
      name: r.name,
      code: r.code,
      price: priceCart(lines, r, offer, now).shipping,
    })),
  };
}
export type CheckoutQuote = Awaited<ReturnType<typeof checkoutQuote>>;
