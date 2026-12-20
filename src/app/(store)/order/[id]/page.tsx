import { OrderDetails } from "@/components/store/OrderDetails";
export const metadata = {
  title: "Order details — Fabrique",
  robots: { index: false },
};
export default async function Page({ params }: PageProps<"/order/[id]">) {
  return <OrderDetails id={(await params).id} />;
}
