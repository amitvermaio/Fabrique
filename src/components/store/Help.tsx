import Link from "next/link";
import { money } from "@/lib/catalog";
import { shippingMethods } from "@/server/queries/product";
import { storeInfo } from "@/server/queries/storeInfo";
import { JsonLd } from "./JsonLd";
export function Help({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <article className="mx-auto w-full max-w-3xl px-gutter py-section">
      <p className="eyebrow text-accent">Fabrique · Client care</p>
      <h1 className="editorial my-5">{title}</h1>
      <p className="mb-8 border-b pb-8 text-lg text-muted-foreground">
        {description}
      </p>
      <div className="space-y-4 leading-7 [&_a]:underline [&_a]:underline-offset-4 [&_h2]:mt-8 [&_h2]:font-display [&_h2]:text-3xl">
        {children}
      </div>
      <Link className="mt-12 inline-flex underline" href="/shop">
        Explore the collection →
      </Link>
    </article>
  );
}
export async function Rates() {
  const rates = await shippingMethods();
  return rates.length ? (
    <>
      {rates
        .filter(
          (r) =>
            r.currency === "INR" && ["standard", "express"].includes(r.code),
        )
        .map((r) => (
          <section key={r.code}>
            <h2>{r.name}</h2>
            <p>
              {money(r.price, r.currency)} · {r.min_days}–{r.max_days} business
              days.{" "}
              {r.code === "standard" && r.free_from !== null && (
                <>
                  Free for merchandise worth {money(r.free_from, r.currency)} or
                  more after discounts.
                </>
              )}
            </p>
          </section>
        ))}
    </>
  ) : (
    <p>Delivery options are currently unavailable.</p>
  );
}
export async function ContactDetails() {
  const info = await storeInfo();
  return (
    <p>
      {info.contact}{" "}
      {info.support_email && (
        <a href={"mailto:" + info.support_email}>{info.support_email}</a>
      )}
    </p>
  );
}
const faq = [
  [
    "Can I check out as a guest?",
    "Yes. Enter an email and an Indian delivery address at checkout. Keep your order confirmation and reference for support.",
  ],
  [
    "How do I compare pieces?",
    "Select Compare on up to four product cards, then open Compare to see prices, sizes, colours and ratings together.",
  ],
  [
    "How do I use a welcome coupon?",
    "Enter the code from your welcome email in your cart or at checkout. One code applies per order. The free delivery threshold is checked after discounts.",
  ],
  [
    "Can I get a restock alert?",
    "Sign in, select a sold-out size and choose the notification option. Manage alerts in your account.",
  ],
  [
    "Where can I track my order?",
    "Open Orders in your account to see status updates and tracking details when available. Guests can use the link in their shipping email.",
  ],
  [
    "How do I request a refund?",
    "Choose a delivered order in your account, select the affected items and provide a reason. Guest customers can use the contact form.",
  ],
  [
    "Are these real purchases?",
    "No. This demonstration uses Stripe test mode. No funds move or goods ship.",
  ],
];
export function Questions() {
  return (
    <>
      <JsonLd
        value={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: faq.map(([name, text]) => ({
            "@type": "Question",
            name,
            acceptedAnswer: { "@type": "Answer", text },
          })),
        }}
      />
      {faq.map(([q, a]) => (
        <details key={q} className="border-b pb-4">
          <summary className="cursor-pointer font-medium">{q}</summary>
          <p className="pt-3 text-muted-foreground">{a}</p>
        </details>
      ))}
      <Link href="/contact">Ask another question</Link>
    </>
  );
}
