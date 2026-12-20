import { catalogAsset } from "@/lib/catalogMedia";
import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { publicClient } from "./publicClient";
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
      .select("code,percent_off,minimum,currency,max_discount")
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
  const client = publicClient();
  async function rows() {
    const fetchPage = (start: number) =>
      client
        .from("products")
        .select(
          "id,name,slug,brand,created_at,model_url,seo_title,seo_description,categories(name,slug),description,product_variants(id,color,size,stock,price,currency,compare_at_price),product_images(url,position),reviews(display_name,rating,body),collection_products(collections(name,slug,description))",
        )
        .eq("published", true)
        .order("created_at", { ascending: false })
        .order("slug")
        .range(start, start + 499)
        .abortSignal(AbortSignal.timeout(10000));
    const first = await fetchPage(0);
    if (first.error) throw new Error("Catalog unavailable");
    const data = first.data;
    while (data.length && data.length % 500 === 0) {
      const next = await fetchPage(data.length);
      if (next.error) throw new Error("Catalog unavailable");
      if (!next.data.length) break;
      data.push(...next.data);
    }
    return data;
  }
  const [catalog, { sold, offer }] = await Promise.all([
    rows(),
    merchandising(),
  ]);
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
  for (const row of catalog) {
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
      brand: row.brand,
      model:
        row.model_url && catalogAsset(row.model_url, true)
          ? row.model_url
          : null,
      seoTitle: row.seo_title,
      seoDescription: row.seo_description,
      created: row.created_at,
      category: row.categories ?? undefined,
      images: row.product_images
        .map((i) => i.url)
        .filter((url) => catalogAsset(url)),
      demoPhoto: seedPhoto(row.slug, first),
      description: row.description,
      image: first && catalogAsset(first) ? first : null,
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
