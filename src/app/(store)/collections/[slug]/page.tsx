import { listingMetadata } from "@/server/queries/listingMetadata";
import { Listing } from "@/components/store/Listing";
export async function generateMetadata({
  searchParams,
  params,
}: PageProps<"/collections/[slug]">) {
  return listingMetadata(
    "collections",
    await searchParams,
    (await params).slug,
  );
}
export default async function Page({
  searchParams,
  params,
}: PageProps<"/collections/[slug]">) {
  return (
    <Listing
      kind="collections"
      params={await searchParams}
      slug={(await params).slug}
    />
  );
}
