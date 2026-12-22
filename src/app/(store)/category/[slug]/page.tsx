import { departments } from "@/server/queries/departments";
import { listingMetadata } from "@/server/queries/listingMetadata";
import { Listing } from "@/components/store/Listing";
export async function generateMetadata({
  searchParams,
  params,
}: PageProps<"/category/[slug]">) {
  return listingMetadata("category", await searchParams, (await params).slug);
}
export default function Page(props: PageProps<"/category/[slug]">) {
  return <Listing kind="category" {...props} />;
}

export async function generateStaticParams() {
  return (await departments()).map(({ slug }) => ({ slug }));
}
