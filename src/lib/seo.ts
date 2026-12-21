import type { Metadata } from "next";
export const site = new URL(
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
);
export function absolute(path: string) {
  return new URL(path, site).href;
}
export function pageMeta(
  path: string,
  title: string,
  description: string,
): Metadata {
  const url = absolute(path);
  return {
    title: title + " — Fabrique",
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: "Fabrique",
      type: "website",
    },
  };
}
