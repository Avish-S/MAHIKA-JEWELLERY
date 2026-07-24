import "server-only";

import { db } from "./db";
import { STOREFRONT_TAG } from "./cache-tags";
import type { HomepageSection, Navigation, Settings } from "@/types";
import { unstable_cache } from "next/cache";

/**
 * CMS engine (Spec Doc 3A §CMS Engine): homepage, navigation, theme and
 * business content all load from the database. No caller may hardcode any of it.
 *
 * These reads are the same for every visitor, so they are wrapped in
 * `unstable_cache`: the result is held in Next's data cache and reused across
 * requests, turning a per-navigation Supabase round-trip into a near-instant
 * cache hit. An admin edit calls `revalidateTag(STOREFRONT_TAG, { expire: 0 })` (see
 * app/actions/admin.ts), which drops these entries immediately — so edits still
 * appear on the very next load. The 60-second `revalidate` is only a safety net.
 */

const readSettings = unstable_cache(
  async (): Promise<Settings> => {
    const settings = await db.get<Settings>("settings", "global");
    if (!settings) {
      throw new Error(
        "Settings document is missing. Run `npm run seed` to initialise the database.",
      );
    }
    return settings;
  },
  ["cms:settings"],
  { tags: [STOREFRONT_TAG], revalidate: 60 },
);

export function getSettings(): Promise<Settings> {
  return readSettings();
}

const readNavigation = unstable_cache(
  async (): Promise<Navigation> => {
    const nav = await db.get<Navigation>("navigation", "main");
    if (!nav) {
      throw new Error(
        "Navigation document is missing. Run `npm run seed` to initialise the database.",
      );
    }

    // Hidden items are filtered here so no consumer has to remember to.
    const prune = (items: Navigation["items"]): Navigation["items"] =>
      items
        .filter((i) => i.visible)
        .sort((a, b) => a.order - b.order)
        .map((i) => ({ ...i, children: i.children ? prune(i.children) : undefined }));

    return { ...nav, items: prune(nav.items) };
  },
  ["cms:navigation"],
  { tags: [STOREFRONT_TAG], revalidate: 60 },
);

export function getNavigation(): Promise<Navigation> {
  return readNavigation();
}

const readHomepageSections = unstable_cache(
  async (): Promise<HomepageSection[]> => db.list<HomepageSection>("homepage_sections"),
  ["cms:homepage_sections"],
  { tags: [STOREFRONT_TAG], revalidate: 60 },
);

export async function getHomepageSections(
  includeHidden = false,
): Promise<HomepageSection[]> {
  const sections = await readHomepageSections();
  return sections
    .filter((s) => includeHidden || s.visible)
    .sort((a, b) => a.order - b.order);
}

export async function getSection(id: string) {
  return db.get<HomepageSection>("homepage_sections", id);
}
