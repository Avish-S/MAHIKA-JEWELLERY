import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Nothing here should ever surface in search results.
      disallow: ["/admin", "/api", "/account", "/checkout", "/cart", "/order"],
    },
    sitemap: `${BASE}/sitemap.xml`,
  };
}
