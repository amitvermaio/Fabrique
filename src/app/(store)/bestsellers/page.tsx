import { Listing } from "@/components/store/Listing";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/bestsellers",
  "Bestsellers",
  "Discover the most popular pieces at Fabrique.",
);

export default function Page(props: PageProps<"/bestsellers">) {
  return <Listing kind="bestsellers" searchParams={props.searchParams} />;
}
