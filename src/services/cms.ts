import "server-only";

import { db } from "./db";
import type { HomepageSection, Navigation, Settings } from "@/types";

/**
 * CMS engine (Spec Doc 3A §CMS Engine): homepage, navigation, theme and
 * business content all load from the database. No caller may hardcode any of it.
 */

export async function getSettings(): Promise<Settings> {
  const settings = await db.get<Settings>("settings", "global");
  if (!settings) {
    throw new Error(
      "Settings document is missing. Run `npm run seed` to initialise the database.",
    );
  }
  return settings;
}

export async function getNavigation(): Promise<Navigation> {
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
}

export async function getHomepageSections(
  includeHidden = false,
): Promise<HomepageSection[]> {
  const sections = await db.list<HomepageSection>("homepage_sections");
  return sections
    .filter((s) => includeHidden || s.visible)
    .sort((a, b) => a.order - b.order);
}

export async function getSection(id: string) {
  return db.get<HomepageSection>("homepage_sections", id);
}
