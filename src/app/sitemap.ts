import { getCategories, getCollections, queryProducts } from "@/services/catalog";
import type { MetadataRoute } from "next";

const BASE = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

/** Sitemap built from live CMS data (Addendum §Performance/SEO). */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Tolerate an unreachable database (e.g. at build time before Supabase is
  // provisioned): fall back to the static routes rather than failing the build.
  let categories: Awaited<ReturnType<typeof getCategories>> = [];
  let collections: Awaited<ReturnType<typeof getCollections>> = [];
  let products: Awaited<ReturnType<typeof queryProducts>> = {
    items: [],
    total: 0,
    page: 1,
    perPage: 0,
    totalPages: 1,
  };
  try {
    [categories, collections, products] = await Promise.all([
      getCategories(),
      getCollections(),
      queryProducts({ perPage: 10_000 }),
    ]);
  } catch {
    // fall through with empty dynamic sections
  }

  const staticRoutes = [
    "",
    "/catalogue",
    "/collections",
    "/about",
    "/contact",
    "/faq",
    "/jewellery-care",
    "/policies/shipping",
    "/policies/returns",
    "/policies/terms",
    "/policies/privacy",
    "/policies/payments",
  ].map((path) => ({
    url: `${BASE}${path}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: path === "" ? 1 : 0.7,
  }));

  return [
    ...staticRoutes,
    ...categories.map((c) => ({
      url: `${BASE}/category/${c.slug}`,
      lastModified: new Date(c.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...collections.map((c) => ({
      url: `${BASE}/collections/${c.slug}`,
      lastModified: new Date(c.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
    ...products.items.map((p) => ({
      url: `${BASE}/product/${p.slug}`,
      lastModified: new Date(p.updatedAt),
      changeFrequency: "weekly" as const,
      priority: 0.9,
    })),
  ];
}
