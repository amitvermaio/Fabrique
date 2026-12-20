import { Listing } from "@/components/store/Listing";
export const metadata = { title: "Shop — Fabrique" };
export default async function Page({ searchParams }: PageProps<"/shop">) {
  return <Listing kind="shop" params={await searchParams} />;
}
