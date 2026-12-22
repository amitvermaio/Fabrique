import { Help } from "@/components/store/Help";
import { pageMeta } from "@/lib/seo";
import Link from "next/link";

import { CookieSettings } from "@/components/store/CookiePreferences";
const title = "Privacy & cookies",
  description =
    "How your information is used when you browse, shop or ask for help.";
export const metadata = pageMeta("/privacy", title, description);
export default function Page() {
  return (
    <Help title={title} description={description}>
      <h2>Shopping and accounts</h2>
      <p>
        We use your email and account details for sign-in, saved addresses,
        orders, returns and support. Supabase stores these records and uploaded
        photos. Approved reviews, including display names and photos, and
        approved Q&A can appear publicly. Return evidence is private.
      </p>
      <h2>Payments and messages</h2>
      <p>
        Stripe hosts test checkout. We store payment references, amounts and
        statuses. Resend delivers transactional messages and optional emails.
        Use the welcome email to unsubscribe from the newsletter, or change
        stock, delivery and cart reminders in{" "}
        <Link href="/account/notifications">email preferences</Link>.
      </p>
      <h2>On this device</h2>
      <p>
        Sign-in and guest checkout use cookies. Browser storage remembers your
        bag, wishlist and browsing preferences. Comparison lasts for this tab.
        Allow history to remember recent searches and up to eight viewed items
        on this device and to personalise the home page using those items and
        your wishlist. With essentials only, searches stay in memory during your
        visit.
      </p>
      <CookieSettings />
      <h2>Questions about your data</h2>
      <p>
        Use <Link href="/contact">Contact</Link> to ask about access,
        corrections or deletion. This is a demonstration store. Use test
        information only.
      </p>
    </Help>
  );
}
