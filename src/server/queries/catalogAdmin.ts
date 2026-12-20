import "server-only";
import { notFound } from "next/navigation";
import { staff, collect, identifier, pageOf } from "./management";
import type { Draft } from "@/schemas/management";
const columns =
  "id,name,slug,description,brand,category_id,published,archived,seo_title,seo_description,model_url,updated_at,product_images(url,position),product_variants(id,updated_at,sku,size,color,price,compare_at_price,stock,low_stock_threshold)";
function products(db: Awaited<ReturnType<typeof staff>>) {
  return collect((a, b) =>
    db
      .from("products")
      .select(columns)
      .order("created_at", { ascending: false })
      .order("id")
      .range(a, b),
  );
}
function draft(row: Awaited<ReturnType<typeof products>>[number]): Draft {
  return {
    id: row.id,
    version: row.updated_at,
    name: row.name,
    slug: row.slug,
    description: row.description,
    brand: row.brand,
    category: row.category_id,
    state: row.archived ? "archived" : row.published ? "published" : "draft",
    seo_title: row.seo_title ?? "",
    seo_description: row.seo_description ?? "",
    model: row.model_url ?? "",
    reason: "",
    images: row.product_images
      .sort((a, b) => a.position - b.position)
      .map((i) => i.url),
    variants: row.product_variants
      .sort((a, b) => a.sku.localeCompare(b.sku))
      .map((v) => ({
        id: v.id,
        version: v.updated_at,
        sku: v.sku,
        size: v.size,
        color: v.color,
        price: (v.price / 100).toFixed(2),
        compare: v.compare_at_price
          ? (v.compare_at_price / 100).toFixed(2)
          : "",
        stock: String(v.stock),
        threshold: String(v.low_stock_threshold),
      })),
  };
}
export async function exportProducts(db: Awaited<ReturnType<typeof staff>>) {
  return (await products(db)).map(draft);
}
export async function productList(raw: unknown) {
  const db = await staff("products");
  return pageOf(await exportProducts(db), raw, (p, f) => !f || f === p.state);
}
export async function inventory(raw: unknown) {
  const db = await staff("inventory");
  const rows = await collect((a, b) =>
    db
      .from("product_variants")
      .select(
        "id,updated_at,size,color,sku,stock,low_stock_threshold,products(name,id,published)",
      )
      .order("stock")
      .order("sku")
      .range(a, b),
  );
  return pageOf(
    rows,
    raw,
    (v, f) =>
      !f ||
      (f === "low" && v.stock <= v.low_stock_threshold) ||
      (f === "empty" && !v.stock),
  );
}
export async function editor(raw: string) {
  const id = raw === "new" ? undefined : identifier(raw);
  const db = await staff("products", "view", id);
  const categories = await collect((a, b) =>
    db.from("categories").select("id,name").order("name").range(a, b),
  );
  if (!id) return { categories };
  const { data, error } = await db
    .from("products")
    .select(columns)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  if (!data) notFound();
  return { categories, initial: draft(data) };
}
