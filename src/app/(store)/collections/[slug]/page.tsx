import { Listing } from "@/components/store/Listing";
export const metadata = { title: "Collections — Fabrique" };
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
