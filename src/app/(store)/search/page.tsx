import { Listing } from "@/components/store/Listing";
export const metadata = {
  robots: { index: false },
  title: "Search — Fabrique",
};
export default function Page(props: PageProps<"/search">) {
  return <Listing kind="search" searchParams={props.searchParams} />;
}
