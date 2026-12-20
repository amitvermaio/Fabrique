import { z } from "zod";
import { editor } from "@/server/queries/catalogAdmin";
import { ProductEditor } from "@/components/admin/ProductEditor";
export default async function ProductPage({
  params,
  searchParams,
}: PageProps<"/admin/products/[id]">) {
  const { categories, initial } = await editor((await params).id);
  const duplicate =
    initial && z.literal("1").safeParse((await searchParams).duplicate).success;
  const suffix = duplicate ? crypto.randomUUID().slice(0, 6) : "";
  const product = duplicate
    ? {
        ...initial,
        id: undefined,
        version: undefined,
        state: "draft" as const,
        name: initial.name + " copy",
        slug: initial.slug + "-" + suffix,
        variants: initial.variants.map((v) => ({
          ...v,
          stock: "0",
          id: undefined,
          version: undefined,
          sku: v.sku + "-" + suffix,
        })),
      }
    : initial;
  return (
    <ProductEditor
      key={suffix || initial?.version || "new"}
      initial={product}
      categories={categories}
    />
  );
}
