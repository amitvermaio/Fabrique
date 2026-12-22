import { listingMetadata } from "@/server/queries/listingMetadata";
import { Listing } from "@/components/store/Listing";
export async function generateMetadata({ searchParams }: PageProps<"/shop">) {
  return listingMetadata("shop", await searchParams);
}
export default function Page(props: PageProps<"/shop">) {
  return <Listing kind="shop" searchParams={props.searchParams} />;
}
