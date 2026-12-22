import { departments } from "./departments";
import { pageMeta } from "@/lib/seo";
import { filtersSchema, slugSchema, type Params } from "@/schemas/catalog";
import { getHome } from "./home";
export async function listingMetadata(
  kind: "shop" | "category" | "collections",
  raw: Params,
  slug?: string,
) {
  const filters = filtersSchema.parse(raw);
  const { collections } = await getHome();
  const group =
    kind === "collections"
      ? collections.find((g) => g.slug === slug)
      : kind === "category"
        ? (await departments()).find((c) => c.slug === slug)
        : undefined;
  if (kind !== "shop" && (!group || !slugSchema.safeParse(slug).success))
    return { robots: { index: false } };
  const path =
    "/" +
    kind +
    (slug ? "/" + slug : "") +
    (filters.page > 1 ? "?page=" + filters.page : "");
  const title = group?.name ?? "Shop all";
  return pageMeta(
    path,
    title + (filters.page > 1 ? " · Page " + filters.page : ""),
    "Explore " +
      title.toLowerCase() +
      " at Fabrique. Browse available colours, sizes and prices.",
  );
}
