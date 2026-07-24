/**
 * Cache tags for the storefront data cache.
 *
 * Read functions in `cms.ts` and `catalog.ts` tag their `unstable_cache`
 * entries with `STOREFRONT_TAG`; admin write actions call
 * `revalidateTag(STOREFRONT_TAG)` so any edit (product, category, homepage,
 * settings, navigation, filters, collections) is reflected on the very next
 * storefront request. One tag keeps invalidation simple and correct — a write
 * clears all shared storefront reads at once, which is cheap given they refill
 * lazily on the next visit.
 */
export const STOREFRONT_TAG = "storefront-data";
