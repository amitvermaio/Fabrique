import { getHome } from "@/server/queries/home";
import { Comparison } from "@/components/store/Comparison";
export const metadata = {
  title: "Compare pieces · Fabrique",
  robots: { index: false },
};
export default async function Compare() {
  return <Comparison products={(await getHome()).products} />;
}
