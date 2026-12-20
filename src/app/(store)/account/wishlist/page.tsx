import { Wishlist } from "@/components/store/Cart";
import { getHome } from "@/server/queries/home";
export default async function Page() {
  const { products } = await getHome();
  return (
    <>
      <h2>My wishlist</h2>
      <Wishlist products={products} />
    </>
  );
}
