import { Help } from "@/components/store/Help";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";

const title = "Terms of use",
  description =
    "Fabrique is a demonstration storefront running Stripe in test mode.";
export const metadata = pageMeta("/terms", title, description);
export default function Page() {
  return (
    <Help title={title} description={description}>
      <h2>Test orders</h2>
      <p>
        Use test payment details only. Checkout demonstrates an order and does
        not arrange a real charge or shipment. Prices are in Indian rupees.
        Availability, discounts and delivery charges are checked again when you
        begin checkout.
      </p>
      <h2>Your account</h2>
      <p>
        Keep your account and sign-in links private. Use the store for your own
        shopping and testing. Do not submit payment card numbers, passwords or
        other sensitive information in messages, reviews or photos.
      </p>
      <h2>Reviews and questions</h2>
      <p>
        Share relevant, accurate information and only upload material you have
        permission to share. Staff review contributions before publication and
        may hide inappropriate content.
      </p>
      <h2>Order help</h2>
      <p>
        Read our <Link href="/shipping">shipping</Link> and{" "}
        <Link href="/returns">returns</Link> guides or{" "}
        <Link href="/contact">send a question</Link>.
      </p>
    </Help>
  );
}
