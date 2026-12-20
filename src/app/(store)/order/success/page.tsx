import { OrderDetails } from "@/components/store/OrderDetails";
export const metadata = {
  title: "Payment confirmation — Fabrique",
  robots: { index: false },
};
export default async function Page({
  searchParams,
}: PageProps<"/order/success">) {
  return <OrderDetails returned id={(await searchParams).order} />;
}
