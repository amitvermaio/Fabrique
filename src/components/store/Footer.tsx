import Link from "next/link";
import { storeInfo } from "@/server/queries/storeInfo";
import { CookieSettings } from "./CookiePreferences";
import { ArrowUp } from "lucide-react";
const groups = [
  ["Client care", ["Contact", "FAQ", "Size guide", "Compare"]],
  ["Orders", ["Shipping", "Returns", "Account", "Wishlist"]],
  ["Information", ["Privacy", "Terms"]],
] as const;
export async function Footer() {
  const info = await storeInfo();
  return (
    <footer className="border-t px-gutter py-10 text-sm">
      <div className="grid grid-cols-2 gap-8 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 space-y-3 wrap-anywhere lg:col-span-1">
          <span className="font-display text-4xl">{info.name}</span>
          <p>{info.contact}</p>
          {info.support_email && (
            <a className="underline" href={"mailto:" + info.support_email}>
              {info.support_email}
            </a>
          )}
        </div>
        {groups.map(([title, labels]) => (
          <section key={title}>
            <h2 className="eyebrow mb-3">{title}</h2>
            <ul className="space-y-1">
              {labels.map((label) => (
                <li key={label}>
                  <Link
                    prefetch={false}
                    href={"/" + label.toLowerCase().replace(" ", "-")}
                    className="inline-flex min-h-9 items-center underline-offset-4 hover:underline"
                  >
                    {label}
                  </Link>
                </li>
              ))}
              {title === "Information" && (
                <li>
                  <CookieSettings />
                </li>
              )}
            </ul>
          </section>
        ))}
      </div>
      <div className="mt-10 flex flex-wrap gap-3 items-center justify-between border-t pt-5">
        <span>© 2026 {info.name}</span>
        <a
          href="#top"
          className="inline-flex min-h-11 items-center gap-3 hover:underline"
        >
          Back to top <ArrowUp size={16} />
        </a>
      </div>
    </footer>
  );
}
