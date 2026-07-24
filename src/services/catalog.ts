import "server-only";

import { db } from "./db";
import type {
  Category,
  Collection,
  FilterGroup,
  FilterOption,
  Paginated,
  Product,
  ProductQuery,
  Review,
} from "@/types";
import { STOREFRONT_TAG } from "./cache-tags";
import { unstable_cache } from "next/cache";

/* ============================================================= Taxonomy === */

// Cross-request cached raw reads. The catalogue is identical for every visitor,
// so the whole-table reads are held in Next's data cache and reused across
// navigations instead of hitting Supabase each time. Admin writes purge these
// via `revalidateTag(STOREFRONT_TAG, { expire: 0 })` (see admin.ts) so edits show at
// once; the 60-second revalidate is only a safety net.
const listCategories = unstable_cache(
  () => db.list<Category>("categories"),
  ["catalog:categories"],
  { tags: [STOREFRONT_TAG], revalidate: 60 },
);
const listCollections = unstable_cache(
  () => db.list<Collection>("collections"),
  ["catalog:collections"],
  { tags: [STOREFRONT_TAG], revalidate: 60 },
);
const listProducts = unstable_cache(
  () => db.list<Product>("products"),
  ["catalog:products"],
  { tags: [STOREFRONT_TAG], revalidate: 60 },
);
const listFilterGroups = unstable_cache(
  () => db.list<FilterGroup>("filter_groups"),
  ["catalog:filter_groups"],
  { tags: [STOREFRONT_TAG], revalidate: 60 },
);
const listFilterOptions = unstable_cache(
  () => db.list<FilterOption>("filter_options"),
  ["catalog:filter_options"],
  { tags: [STOREFRONT_TAG], revalidate: 60 },
);

export async function getCategories(includeHidden = false) {
  const all = await listCategories();
  return all
    .filter((c) => includeHidden || c.visible)
    .sort((a, b) => a.order - b.order);
}

export async function getCategoryBySlug(slug: string) {
  const all = await listCategories();
  return all.find((c) => c.slug === slug) ?? null;
}

export async function getCollections(includeHidden = false) {
  const all = await listCollections();
  return all
    .filter((c) => includeHidden || c.visible)
    .sort((a, b) => a.order - b.order);
}

export async function getCollectionBySlug(slug: string) {
  const all = await listCollections();
  return all.find((c) => c.slug === slug) ?? null;
}

/* =============================================== Dynamic filter assembly === */

export interface ResolvedFilterOption {
  label: string;
  value: string;
  count: number;
  colorHex?: string;
}

export interface ResolvedFilterGroup {
  id: string;
  name: string;
  slug: string;
  type: FilterGroup["type"];
  collapsed: boolean;
  range?: FilterGroup["range"];
  options: ResolvedFilterOption[];
}

/**
 * Builds the filter sidebar entirely from admin-managed data (Spec Doc 1A §9).
 *
 * Groups sourced from `categories`/`collections` derive their options from the
 * taxonomy so there is one source of truth; `static` groups read their
 * FilterOption documents. Counts reflect the products actually in scope, so an
 * option that would return nothing is dropped rather than shown as a dead end.
 */
export async function getFilterGroups(opts?: {
  categoryId?: string;
  scope?: Product[];
}): Promise<ResolvedFilterGroup[]> {
  const [groups, options, cats, cols] = await Promise.all([
    listFilterGroups(),
    listFilterOptions(),
    getCategories(),
    getCollections(),
  ]);

  const scope = opts?.scope ?? (await getActiveProducts());

  const visible = groups
    .filter((g) => g.visible)
    .filter(
      (g) =>
        g.categoryIds.length === 0 ||
        (opts?.categoryId ? g.categoryIds.includes(opts.categoryId) : true),
    )
    .sort((a, b) => a.order - b.order);

  return visible
    .map((group): ResolvedFilterGroup => {
      let resolved: ResolvedFilterOption[] = [];

      if (group.source === "categories") {
        resolved = cats.map((c) => ({
          label: c.name,
          value: c.slug,
          count: scope.filter((p) => p.categoryId === c.id).length,
        }));
      } else if (group.source === "collections") {
        resolved = cols.map((c) => ({
          label: c.name,
          value: c.slug,
          count: scope.filter((p) => p.collectionIds.includes(c.id)).length,
        }));
      } else if (group.type !== "range") {
        resolved = options
          .filter((o) => o.groupId === group.id && o.visible)
          .sort((a, b) => a.order - b.order)
          .map((o) => ({
            label: o.label,
            value: o.value,
            colorHex: o.colorHex,
            count: scope.filter((p) =>
              (p.attributes[group.slug] ?? []).includes(o.value),
            ).length,
          }));
      }

      return {
        id: group.id,
        name: group.name,
        slug: group.slug,
        type: group.type,
        collapsed: group.collapsed ?? false,
        range: group.range,
        options: resolved.filter((o) => o.count > 0),
      };
    })
    .filter((g) => g.type === "range" || g.options.length > 0);
}

/* ============================================================== Products === */

async function getActiveProducts() {
  const all = await listProducts();
  return all.filter((p) => p.status === "active");
}

/** Cheap fuzzy match: token subsequence over title, tags and SKU. */
function matchesSearch(product: Product, term: string) {
  const q = term.trim().toLowerCase();
  if (!q) return true;

  const haystack = [
    product.title,
    product.subtitle ?? "",
    product.sku,
    ...product.tags,
  ]
    .join(" ")
    .toLowerCase();

  // Every whitespace-separated token must appear somewhere.
  return q.split(/\s+/).every((token) => haystack.includes(token));
}

const sorters: Record<
  NonNullable<ProductQuery["sort"]>,
  (a: Product, b: Product) => number
> = {
  newest: (a, b) => b.createdAt.localeCompare(a.createdAt),
  price_asc: (a, b) => a.price - b.price,
  price_desc: (a, b) => b.price - a.price,
  rating: (a, b) => b.ratingAvg - a.ratingAvg || b.ratingCount - a.ratingCount,
  popular: (a, b) => b.ratingCount - a.ratingCount,
};

export async function queryProducts(
  query: ProductQuery = {},
): Promise<Paginated<Product>> {
  const {
    categorySlug,
    collectionSlug,
    search,
    attributes = {},
    minPrice,
    maxPrice,
    sort = "newest",
    page = 1,
    perPage = 12,
    featured,
    isNew,
    isBestSeller,
    status = "active",
  } = query;

  const all = await listProducts();

  const [cats, cols] = await Promise.all([getCategories(), getCollections()]);
  const categoryIdBySlug = new Map(cats.map((c) => [c.slug, c.id]));
  const collectionIdBySlug = new Map(cols.map((c) => [c.slug, c.id]));

  let items = all.filter((p) => status === "any" || p.status === status);

  if (categorySlug) {
    const id = categoryIdBySlug.get(categorySlug);
    items = items.filter((p) => p.categoryId === id);
  }

  if (collectionSlug) {
    const id = collectionIdBySlug.get(collectionSlug);
    items = items.filter((p) => (id ? p.collectionIds.includes(id) : false));
  }

  if (featured) items = items.filter((p) => p.featured);
  if (isNew) items = items.filter((p) => p.isNew);
  if (isBestSeller) items = items.filter((p) => p.isBestSeller);

  if (search) items = items.filter((p) => matchesSearch(p, search));

  if (minPrice !== undefined) items = items.filter((p) => p.price >= minPrice);
  if (maxPrice !== undefined) items = items.filter((p) => p.price <= maxPrice);

  // Dynamic attribute predicates. `category` and `collection` are resolved
  // against the taxonomy; everything else reads Product.attributes[slug].
  for (const [slug, values] of Object.entries(attributes)) {
    if (!values?.length) continue;

    if (slug === "category") {
      const ids = values
        .map((v) => categoryIdBySlug.get(v))
        .filter((v): v is string => Boolean(v));
      items = items.filter((p) => ids.includes(p.categoryId));
      continue;
    }

    if (slug === "collection") {
      const ids = values
        .map((v) => collectionIdBySlug.get(v))
        .filter((v): v is string => Boolean(v));
      items = items.filter((p) =>
        p.collectionIds.some((id) => ids.includes(id)),
      );
      continue;
    }

    // Within one group the options are OR'd; across groups they are AND'd —
    // the behaviour shoppers expect from a faceted sidebar.
    items = items.filter((p) =>
      values.some((v) => (p.attributes[slug] ?? []).includes(v)),
    );
  }

  // `parseProductQuery` already validates the URL value against an allowlist;
  // the fallback guards callers that bypass it, since `sort(undefined)` would
  // silently leave the order untouched rather than erroring.
  items.sort(sorters[sort] ?? sorters.newest);

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * perPage;

  return {
    items: items.slice(start, start + perPage),
    total,
    page: safePage,
    perPage,
    totalPages,
  };
}

export async function getProductBySlug(slug: string) {
  const all = await listProducts();
  return all.find((p) => p.slug === slug) ?? null;
}

export async function getProductById(id: string) {
  return db.get<Product>("products", id);
}

export async function getProductsByIds(ids: string[]) {
  if (!ids.length) return [];
  const all = await listProducts();
  const map = new Map(all.map((p) => [p.id, p]));
  return ids.map((id) => map.get(id)).filter((p): p is Product => Boolean(p));
}

/**
 * Related products (Spec Doc 3B §Recommendation Engine): admin-pinned ids win,
 * then same-category, then shared tags.
 */
export async function getRelatedProducts(product: Product, limit = 4) {
  if (product.relatedIds.length) {
    const pinned = await getProductsByIds(product.relatedIds);
    if (pinned.length >= limit) return pinned.slice(0, limit);
  }

  const all = await getActiveProducts();
  const pool = all.filter((p) => p.id !== product.id);

  const scored = pool
    .map((p) => {
      let score = 0;
      if (p.categoryId === product.categoryId) score += 3;
      score += p.tags.filter((t) => product.tags.includes(t)).length;
      score += p.collectionIds.filter((c) =>
        product.collectionIds.includes(c),
      ).length;
      return { p, score };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.p.ratingAvg - a.p.ratingAvg);

  const pinnedFirst = await getProductsByIds(product.relatedIds);
  const merged = [...pinnedFirst, ...scored.map((s) => s.p)];

  // De-duplicate while preserving pinned-first ordering.
  return [...new Map(merged.map((p) => [p.id, p])).values()].slice(0, limit);
}

/** "Frequently bought together" — cheapest complements from other categories. */
export async function getFrequentlyBoughtTogether(product: Product, limit = 2) {
  const all = await getActiveProducts();
  return all
    .filter((p) => p.id !== product.id && p.categoryId !== product.categoryId)
    .filter((p) =>
      p.collectionIds.some((c) => product.collectionIds.includes(c)),
    )
    .sort((a, b) => a.price - b.price)
    .slice(0, limit);
}

export async function searchSuggestions(term: string, limit = 6) {
  if (!term.trim()) return [];
  const all = await getActiveProducts();
  const cats = await getCategories();

  const matched = all.filter((p) => matchesSearch(p, term)).slice(0, limit);

  return matched.map((p) => ({
    id: p.id,
    title: p.title,
    slug: p.slug,
    price: p.price,
    image: p.images[0]?.url ?? "",
    category: cats.find((c) => c.id === p.categoryId)?.name ?? "",
  }));
}

/* =============================================================== Reviews === */

export async function getReviewsForProduct(productId: string) {
  const all = await db.list<Review>("reviews");
  return all
    .filter((r) => r.productId === productId && r.approved)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
