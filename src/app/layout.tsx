import { site } from "@/lib/seo";
import type { Metadata } from "next";
import { DM_Sans, Libre_Caslon_Display } from "next/font/google";
import { Providers } from "@/components/shared/Providers";
import "./globals.css";

const body = DM_Sans({ subsets: ["latin"], variable: "--font-body" });
const display = Libre_Caslon_Display({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-editorial",
});

export const metadata: Metadata = {
  metadataBase: site,
  title: "Fabrique — The Coastal Edit",
  description:
    "Discover Fabrique’s coastal collection of sculptural outerwear, soft knits and relaxed tailoring.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${body.variable} ${display.variable}`}
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(["yes","no"].includes(localStorage.getItem("fabrique-personalisation")))document.documentElement.dataset.historyChoice="set"}catch{}`,
          }}
        />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
