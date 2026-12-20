import { parse } from "csv-parse/sync";
import { csvRow } from "@/lib/admin";
import type { Draft } from "@/schemas/management";
const headers = [
  "id",
  "version",
  "slug",
  "name",
  "brand",
  "description",
  "category",
  "state",
  "seo_title",
  "seo_description",
  "images",
  "model",
  "variant_id",
  "variant_version",
  "sku",
  "size",
  "color",
  "price",
  "compare",
  "stock",
  "threshold",
  "reason",
];
export function catalogCsv(products: Draft[]) {
  return (
    "\uFEFF" +
    csvRow(headers) +
    products
      .flatMap((p) =>
        p.variants.map((v) =>
          csvRow([
            p.id ?? "",
            p.version ?? "",
            p.slug,
            p.name,
            p.brand,
            p.description,
            p.category,
            p.state,
            p.seo_title,
            p.seo_description,
            p.images.join("|"),
            p.model,
            v.id ?? "",
            v.version ?? "",
            v.sku,
            v.size,
            v.color,
            v.price,
            v.compare,
            v.stock,
            v.threshold,
            p.reason,
          ]),
        ),
      )
      .join("")
  );
}
export function parseCatalog(input: string) {
  const rows: string[][] = parse(input, {
    bom: true,
    skip_empty_lines: true,
    max_record_size: 65000,
  });
  if (rows.shift()?.join(",") !== headers.join(",") || rows.length > 10000)
    throw Error("Use the exported headers and at most 10,000 variants.");
  const groups = new Map<string, Draft>();
  for (const row of rows) {
    const [
      id,
      version,
      slug,
      name,
      brand,
      description,
      category,
      state,
      seo_title,
      seo_description,
      images,
      model,
      vid,
      vversion,
      sku,
      size,
      color,
      price,
      compare,
      stock,
      threshold,
      reason,
    ] = row.map((x) => x.replace(/^'(?=\s*[=+@-]|[\t\r\n])/, ""));
    if (state !== "draft" && state !== "published" && state !== "archived")
      throw Error("Use draft, published or archived.");
    const product = {
      id: id || undefined,
      version: version || undefined,
      slug,
      name,
      brand,
      description,
      category,
      state,
      seo_title,
      seo_description,
      images: images ? images.split("|") : [],
      model,
      reason,
    } satisfies Omit<Draft, "variants">;
    const previous = groups.get(slug);
    if (
      previous &&
      JSON.stringify({ ...previous, variants: undefined }) !==
        JSON.stringify(product)
    )
      throw Error("Conflicting product fields for " + slug);
    const current: Draft = previous ?? { ...product, variants: [] };
    current.variants.push({
      id: vid || undefined,
      version: vversion || undefined,
      sku,
      size,
      color,
      price,
      compare,
      stock,
      threshold,
    });
    groups.set(slug, current);
  }
  return [...groups.values()];
}
