import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
import { getHome } from "@/server/queries/home";
import { cacheLife, cacheTag } from "next/cache";
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  "use cache";
  cacheLife("minutes");
  cacheTag("catalog");
  const { products, collections } = await getHome();
  const paths = new Set([
    "/",
    "/shop",
    "/new-arrivals",
    "/bestsellers",
    "/sale",
    "/faq",
    "/size-guide",
    "/contact",
    "/privacy",
    "/terms",
    "/shipping",
    "/returns",
  ]);
  for (const p of products) {
    paths.add("/product/" + p.slug);
    if (p.category) paths.add("/category/" + p.category.slug);
  }
  for (const c of collections) paths.add("/collections/" + c.slug);
  return [...paths].map((path) => ({ url: absolute(path) }));
}
