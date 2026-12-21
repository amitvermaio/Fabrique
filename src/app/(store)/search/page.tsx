import { Listing } from "@/components/store/Listing";
export const metadata = {
  robots: { index: false },
  title: "Search — Fabrique",
};
export default async function Page({ searchParams }: PageProps<"/search">) {
  return <Listing kind="search" params={await searchParams} />;
}
