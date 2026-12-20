import { Wishlist } from "@/components/store/Cart";
import { getHome } from "@/server/queries/home";
export const metadata = {
  title: "Wishlist — Fabrique",
  robots: { index: false },
};
export default async function Page() {
  const { products } = await getHome();
  return (
    <div className="mx-auto w-full max-w-7xl px-gutter py-section">
      <h1 className="editorial mb-8">Your wishlist</h1>
      <Wishlist products={products} />
    </div>
  );
}
