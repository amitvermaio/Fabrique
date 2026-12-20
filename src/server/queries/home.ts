import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { publicConfig } from "@/lib/supabase/config";
import { serviceClient } from "@/lib/supabase/admin";
import { rankProducts, sizeOrder, type Product } from "@/lib/catalog";
import { seedPhoto } from "./seedPhotos";

// Only public campaign terms and aggregate ranks leave the server.
async function merchandising() {
  const sold = new Map<string, number>();
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return { sold, offer: null };
  const service = serviceClient();
  const [promo, lines] = await Promise.all([
    service
      .from("coupons")
      .select("code,percent_off,minimum,currency")
      .eq("code", "WELCOME10")
      .eq("active", true)
      .lte("starts_at", new Date().toISOString())
      .or("ends_at.is.null,ends_at.gt." + new Date().toISOString())
      .maybeSingle(),
    service
      .from("order_items")
      .select("variant_id,quantity,orders!inner(status)")
      .in("orders.status", ["paid", "processing", "shipped", "delivered"])
      .order("created_at", { ascending: false })
      .limit(1000),
  ]);
  for (const line of lines.data ?? [])
    sold.set(line.variant_id, (sold.get(line.variant_id) ?? 0) + line.quantity);
  return { sold, offer: promo.data };
}

export async function getHome() {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog", "home");
  const { url, key } = publicConfig();
  const client = createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const [result, { sold, offer }] = await Promise.all([
    client
      .from("products")
      .select(
        "id,name,slug,description,product_variants(id,color,size,stock,price,currency,compare_at_price),product_images(url,position),reviews(display_name,rating,body),collection_products(collections(name,slug,description))",
      )
      .eq("published", true)
      .order("created_at", { ascending: false })
      .order("slug")
      .limit(100)
      .abortSignal(AbortSignal.timeout(10000)),
    merchandising(),
  ]);
  if (result.error) throw new Error("Catalog unavailable");
  const collections = new Map<
    string,
    { name: string; slug: string; description: string }
  >();
  const testimonials: {
    name: string;
    text: string;
    product: string;
    rating: number;
  }[] = [];
  const products: Product[] = [];
  for (const row of result.data) {
    if (!row.product_variants.length) continue;
    const tags: string[] = [];
    for (const { collections: group } of row.collection_products) {
      if (group) {
        collections.set(group.slug, group);
        tags.push(group.slug);
      }
    }
    const reviews = row.reviews;
    if (reviews.length)
      testimonials.push({
        name: reviews[0].display_name,
        text: reviews[0].body,
        product: row.name,
        rating: reviews[0].rating,
      });
    const first = row.product_images.sort((a, b) => a.position - b.position)[0]
      ?.url;
    products.push({
      id: row.id,
      name: row.name,
      slug: row.slug,
      demoPhoto: seedPhoto(row.slug, first),
      description: row.description,
      image: first?.startsWith("https://images.unsplash.com/photo-")
        ? first
        : null,
      variants: row.product_variants.sort(
        (a, b) =>
          Number(!a.stock) - Number(!b.stock) ||
          sizeOrder.indexOf(a.size) - sizeOrder.indexOf(b.size),
      ),
      rating: reviews.length
        ? reviews.reduce((n, r) => n + r.rating, 0) / reviews.length
        : null,
      reviewCount: reviews.length,
      collections: tags,
    });
  }
  return {
    products,
    collections: [...collections.values()],
    testimonials: testimonials.slice(0, 6),
    ranking: rankProducts(products, sold),
    offer,
  };
}
export type HomeData = Awaited<ReturnType<typeof getHome>>;
