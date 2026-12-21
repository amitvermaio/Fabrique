import { cacheLife, cacheTag } from "next/cache";
import { storeInfo } from "./storeInfo";
import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { slugSchema } from "@/schemas/catalog";
import { getHome } from "./home";
import { publicClient } from "./publicClient";

export const productBySlug = cache(async (raw: string) => {
  const parsed = slugSchema.safeParse(raw);
  if (!parsed.success) notFound();
  const { products } = await getHome();
  const product = products.find((p) => p.slug === parsed.data);
  if (!product) notFound();
  return product;
});
export async function stockFor(id: string) {
  const { data, error } = await publicClient()
    .from("product_variants")
    .select("id,stock,color,size,price,currency,compare_at_price")
    .eq("product_id", id);
  if (error) throw new Error("Inventory unavailable");
  return data;
}
export async function shippingMethods() {
  const { data, error } = await publicClient()
    .from("shipping_methods")
    .select("name,code,price,currency,min_days,max_days,free_from")
    .eq("active", true)
    .order("price");
  if (error) throw new Error("Shipping unavailable");
  const info = await storeInfo();
  return data.map((r) => ({ ...r, tax_bps: info.tax_bps }));
}

// Display only. Cart and checkout always read live shipping rules.
export async function deliveryDisplay() {
  "use cache";
  cacheTag("catalog");
  cacheLife("minutes");
  return shippingMethods();
}
