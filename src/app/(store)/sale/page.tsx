import { Listing } from "@/components/store/Listing";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/sale",
  "Sale",
  "Shop reduced prices across the Fabrique collection.",
);

export default function Page(props: PageProps<"/sale">) {
  return <Listing kind="sale" searchParams={props.searchParams} />;
}
