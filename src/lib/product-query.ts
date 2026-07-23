import type { ProductQuery, ProductSort } from "@/types";

/**
 * Filter state lives in the URL, not component state — so a filtered view is
 * shareable, survives a refresh, and the back button behaves. Reserved keys are
 * fixed; every other key is treated as a dynamic filter group slug, which is
 * what lets an admin add a new group without touching this file.
 */

export const RESERVED_KEYS = new Set([
  "q",
  "sort",
  "page",
  "view",
  "min",
  "max",
  "new",
  "best",
  "featured",
]);

const SORTS: ProductSort[] = [
  "newest",
  "price_asc",
  "price_desc",
  "rating",
  "popular",
];

export const SORT_LABELS: Record<ProductSort, string> = {
  newest: "Newest First",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
  rating: "Highest Rated",
  popular: "Most Popular",
};

export type SearchParams = Record<string, string | string[] | undefined>;

const first = (value: string | string[] | undefined) =>
  Array.isArray(value) ? value[0] : value;

/** Multi-value params arrive either repeated (?m=a&m=b) or comma-joined. */
function toList(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value : [value];
  return raw
    .flatMap((v) => v.split(","))
    .map((v) => v.trim())
    .filter(Boolean);
}

export function parseProductQuery(
  params: SearchParams,
  overrides: Partial<ProductQuery> = {},
): ProductQuery {
  const attributes: Record<string, string[]> = {};

  for (const [key, value] of Object.entries(params)) {
    if (RESERVED_KEYS.has(key)) continue;
    const values = toList(value);
    if (values.length) attributes[key] = values;
  }

  const sortParam = first(params.sort) as ProductSort | undefined;
  const pageParam = Number(first(params.page));
  const min = Number(first(params.min));
  const max = Number(first(params.max));

  return {
    search: first(params.q) || undefined,
    sort: sortParam && SORTS.includes(sortParam) ? sortParam : "newest",
    page: Number.isFinite(pageParam) && pageParam > 0 ? pageParam : 1,
    minPrice: Number.isFinite(min) && min > 0 ? min : undefined,
    maxPrice: Number.isFinite(max) && max > 0 ? max : undefined,
    isNew: first(params.new) === "1" || undefined,
    isBestSeller: first(params.best) === "1" || undefined,
    featured: first(params.featured) === "1" || undefined,
    attributes,
    ...overrides,
  };
}

export function parseView(params: SearchParams): "grid" | "list" {
  return first(params.view) === "list" ? "list" : "grid";
}

/** True when anything narrowing is applied — drives the "Clear all" affordance. */
export function hasActiveFilters(params: SearchParams) {
  return Object.entries(params).some(([key, value]) => {
    if (key === "min" || key === "max" || key === "q") return Boolean(first(value));
    if (RESERVED_KEYS.has(key)) return false;
    return toList(value).length > 0;
  });
}

export function countActiveFilters(params: SearchParams) {
  let count = 0;
  for (const [key, value] of Object.entries(params)) {
    if (key === "min" || key === "max") {
      if (first(value)) count += 1;
      continue;
    }
    if (RESERVED_KEYS.has(key)) continue;
    count += toList(value).length;
  }
  return count;
}
