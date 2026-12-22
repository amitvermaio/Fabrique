import { cache } from "react";
import { getHome } from "@/server/queries/home";
import { ProductPhoto } from "./CatalogImage";

// Current public catalog only. Archived items keep their order snapshot text.
const photosByVariant = cache(async () => {
  const { products } = await getHome();
  return new Map(
    products.flatMap((product) =>
      product.variants.map((variant) => [variant.id, product] as const),
    ),
  );
});

export async function OrderThumbnail({
  item,
}: {
  item: { variant_id: string; product_name: string };
}) {
  const photos = await photosByVariant().catch(() => null);
  const product = photos?.get(item.variant_id);
  return (
    <span className="relative block aspect-[4/5] w-14 shrink-0">
      <ProductPhoto
        product={{
          name: item.product_name,
          image: product?.image ?? null,
          demoPhoto: product?.demoPhoto,
        }}
      />
    </span>
  );
}
