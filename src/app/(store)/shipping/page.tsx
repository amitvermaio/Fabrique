import { Help, Rates } from "@/components/store/Help";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";

const title = "Shipping & delivery",
  description =
    "Delivery options for Indian addresses. These are test estimates and no physical parcel is dispatched.";
export const metadata = pageMeta("/shipping", title, description);
export default function Page() {
  return (
    <Help title={title} description={description}>
      <Rates />
      <h2>Check a destination</h2>
      <p>
        Enter a six-digit PIN code on a product page for estimated dates.
        Estimates count weekdays and may vary by destination. They do not
        account for public holidays or carrier delays.
      </p>
      <h2>After checkout</h2>
      <p>
        Look for your confirmation and shipping updates. Signed-in customers can
        follow the timeline in <Link href="/account/orders">Orders</Link>. For a
        missing update, <Link href="/contact">contact support</Link>.
      </p>
    </Help>
  );
}
