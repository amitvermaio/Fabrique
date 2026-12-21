import { Help } from "@/components/store/Help";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";

const title = "Returns & refunds",
  description =
    "Request help with a delivered order, including a single item from a larger purchase.";
export const metadata = pageMeta("/returns", title, description);
export default function Page() {
  return (
    <Help title={title} description={description}>
      <h2>Start a request</h2>
      <p>
        Open <Link href="/account/orders">your orders</Link> and select a
        delivered order. Choose the pieces, quantity and request type. Explain
        the problem and include up to three photos if useful. For guest orders,{" "}
        <Link href="/contact">contact support</Link> with the order reference.
      </p>
      <h2>What happens next</h2>
      <p>
        The team reviews your request. Wait for instructions before sending
        anything. You can check its status in your account. If a request is
        rejected, contact us with any additional information.
      </p>
      <h2>Refunds</h2>
      <p>
        Approved refunds go to the original payment method after confirmation
        from Stripe. Discounts and earlier refunds can affect the amount. This
        test store does not move real funds.
      </p>
    </Help>
  );
}
