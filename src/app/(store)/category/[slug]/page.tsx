import { listingMetadata } from "@/server/queries/listingMetadata";
import { Listing } from "@/components/store/Listing";
export async function generateMetadata({
  searchParams,
  params,
}: PageProps<"/category/[slug]">) {
  return listingMetadata("category", await searchParams, (await params).slug);
}
export default async function Page({
  searchParams,
  params,
}: PageProps<"/category/[slug]">) {
  return (
    <Listing
      kind="category"
      params={await searchParams}
      slug={(await params).slug}
    />
  );
}
