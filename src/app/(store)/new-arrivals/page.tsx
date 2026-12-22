import { Listing } from "@/components/store/Listing";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta(
  "/new-arrivals",
  "New arrivals",
  "Explore the latest pieces to arrive at Fabrique.",
);

export default function Page(props: PageProps<"/new-arrivals">) {
  return <Listing kind="new-arrivals" searchParams={props.searchParams} />;
}
