import { getHome } from "@/server/queries/home";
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
export default function Page(props: PageProps<"/collections/[slug]">) {
  return <Listing kind="collections" {...props} />;
}

export async function generateStaticParams() {
  return (await getHome()).collections.map(({ slug }) => ({ slug }));
}
