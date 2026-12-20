import { Listing } from "@/components/store/Listing";
export const metadata = { title: "Category — Fabrique" };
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
