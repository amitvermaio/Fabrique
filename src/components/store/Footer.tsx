import Link from "next/link";
import { ArrowUp } from "lucide-react";
import { absolute } from "@/lib/seo";
import { storeInfo } from "@/server/queries/storeInfo";
import { CookieSettings } from "./CookiePreferences";
import { Newsletter } from "./Newsletter";
import { FooterWordmark } from "./FooterWordmark";
import styles from "./Footer.module.css";

const groups = {
  Shop: {
    "All pieces": "/shop",
    "New arrivals": "/#arrivals",
    Bestsellers: "/#bestsellers",
    Compare: "/compare",
  },
  "Customer care": {
    Contact: "/contact",
    FAQ: "/faq",
    "Size guide": "/size-guide",
    "My account": "/account",
    Wishlist: "/wishlist",
  },
  Company: { "Our story": "/#story", "Fabrique in focus": "/#gallery" },
  Legal: {
    Privacy: "/privacy",
    Terms: "/terms",
    Shipping: "/shipping",
    Returns: "/returns",
  },
};

const url = encodeURIComponent(absolute("/"));
const shares = {
  WhatsApp: "https://wa.me/?text=" + url,
  Facebook: "https://www.facebook.com/sharer/sharer.php?u=" + url,
  LinkedIn: "https://www.linkedin.com/sharing/share-offsite/?url=" + url,
};

function CardMarks() {
  return (
    <svg
      width="144"
      height="26"
      viewBox="0 0 144 26"
      role="img"
      aria-label="Visa, Mastercard and American Express"
    >
      {[0, 50, 100].map((x) => (
        <rect
          key={x}
          x={x + 0.5}
          y=".5"
          width="43"
          height="25"
          rx="4"
          stroke="currentColor"
          strokeOpacity=".42"
          fill="none"
        />
      ))}
      <g fill="currentColor">
        <text
          x="22"
          y="18"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="14"
          fontWeight="900"
          fontStyle="italic"
        >
          VISA
        </text>
        <circle cx="67" cy="13" r="8" />
        <circle cx="77" cy="13" r="8" opacity=".6" />
        <text
          x="122"
          y="17"
          textAnchor="middle"
          fontFamily="Arial, sans-serif"
          fontSize="12"
          fontWeight="900"
        >
          AMEX
        </text>
      </g>
    </svg>
  );
}

export async function Footer() {
  const info = await storeInfo();
  return (
    <footer className={styles.footer}>
      <div className="px-gutter pt-12 text-sm lg:pt-20">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr] lg:gap-[4vw] xl:gap-[7vw]">
          <div>
            <Newsletter />
            <div className="mt-5 flex flex-wrap items-center gap-x-4 text-xs">
              <span className="text-white">Share Fabrique</span>
              {Object.entries(shares).map(([label, href]) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {label}
                </a>
              ))}
            </div>
          </div>
          <nav
            aria-label="Footer"
            className="grid grid-cols-2 gap-x-5 gap-y-7 sm:grid-cols-4"
          >
            {Object.entries(groups).map(([title, links]) => (
              <section key={title} className="min-w-0 wrap-anywhere">
                <h2 className="mb-3 font-medium text-white">{title}</h2>
                <ul>
                  {Object.entries(links).map(([label, href]) => (
                    <li key={label}>
                      <Link prefetch={false} href={href}>
                        {label}
                      </Link>
                    </li>
                  ))}
                  {title === "Legal" && (
                    <li>
                      <CookieSettings />
                    </li>
                  )}
                </ul>
                {title === "Company" && (
                  <>
                    {info.support_email && (
                      <a href={"mailto:" + info.support_email}>
                        {info.support_email}
                      </a>
                    )}
                    <p className="mt-2 leading-6">{info.contact}</p>
                  </>
                )}
              </section>
            ))}
          </nav>
        </div>
        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t border-white/20 py-5 text-xs lg:mt-16 lg:py-8">
          <span>© 2026 {info.name}</span>
          <div className="order-first w-full sm:order-none sm:ml-auto sm:w-auto sm:mr-6">
            <CardMarks />
          </div>
          <a href="#top" className="gap-2">
            Back to top <ArrowUp size={15} />
          </a>
        </div>
      </div>
      <FooterWordmark />
    </footer>
  );
}
