import type { MetadataRoute } from "next";
import { absolute } from "@/lib/seo";
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/api/product-image/"],
      disallow: [
        "/admin",
        "/account",
        "/api/",
        "/auth/",
        "/cart",
        "/checkout",
        "/order/",
        "/wishlist",
        "/compare",
        "/search",
        "/unsubscribe",
        "/login",
        "/register",
        "/forgot-password",
        "/reset-password",
      ],
    },
    sitemap: absolute("/sitemap.xml"),
  };
}
