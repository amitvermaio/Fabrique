import { Help, ContactDetails } from "@/components/store/Help";
import { pageMeta } from "@/lib/seo";

import { SupportForm } from "@/components/store/SupportForm";

const title = "Contact us",
  description =
    "Ask about an order, sizing or your account. Include the order reference if you have one. Never send passwords or card details.";
export const metadata = pageMeta("/contact", title, description);
export default function Page() {
  return (
    <Help title={title} description={description}>
      <ContactDetails />
      <SupportForm />
    </Help>
  );
}
