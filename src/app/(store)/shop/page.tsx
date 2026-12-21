import { listingMetadata } from "@/server/queries/listingMetadata";
import { Listing } from "@/components/store/Listing";
export async function generateMetadata({ searchParams }: PageProps<"/shop">) {
  return listingMetadata("shop", await searchParams);
}
export default async function Page({ searchParams }: PageProps<"/shop">) {
  return <Listing kind="shop" params={await searchParams} />;
}
