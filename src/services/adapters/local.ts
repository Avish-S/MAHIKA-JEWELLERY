import "server-only";

import {
  categories,
  collections,
  coupons,
  filterGroups,
  filterOptions,
  homepageSections,
  navigation,
  products,
  reviews,
  settings,
  warehouses,
} from "@/data/seed";
import type { Adapter, CollectionName, Doc } from "./types";
import fs from "node:fs/promises";
import path from "node:path";

/**
 * File-backed adapter used until the Supabase project is wired up.
 *
 * It persists to `.data/db.json` so that admin edits survive a restart, which
 * makes the CMS genuinely testable before any keys exist. Writes are
 * serialised through a promise chain — this process is the only writer, so a
 * mutex is sufficient to keep the file consistent.
 */

const DB_PATH = path.join(process.cwd(), ".data", "db.json");

type Database = Record<string, Doc[]>;

function seedDatabase(): Database {
  return {
    products: products as unknown as Doc[],
    categories: categories as unknown as Doc[],
    collections: collections as unknown as Doc[],
    filter_groups: filterGroups as unknown as Doc[],
    filter_options: filterOptions as unknown as Doc[],
    reviews: reviews as unknown as Doc[],
    coupons: coupons as unknown as Doc[],
    homepage_sections: homepageSections as unknown as Doc[],
    settings: [settings as unknown as Doc],
    navigation: [navigation as unknown as Doc],
    warehouses: warehouses as unknown as Doc[],
    users: [],
    orders: [],
    returns: [],
    notifications: [],
    media: [],
    audit_logs: [],
    inventory_logs: [],
  };
}

let cache: Database | null = null;
let cacheMtime = 0;
let writeQueue: Promise<unknown> = Promise.resolve();

/**
 * Reads the database, invalidating the cache whenever the file has changed on
 * disk.
 *
 * The mtime check is load-bearing, not an optimisation. Next.js bundles route
 * handlers and pages separately, so this module can exist as more than one
 * instance in the same server — each with its own `cache`. Without this, an
 * order written by /api/checkout/verify is invisible to /order/[id], which
 * renders a 404 for an order that plainly exists.
 */
async function load(): Promise<Database> {
  try {
    const { mtimeMs } = await fs.stat(DB_PATH);

    if (cache && mtimeMs === cacheMtime) return cache;

    const raw = await fs.readFile(DB_PATH, "utf8");
    cache = JSON.parse(raw) as Database;
    cacheMtime = mtimeMs;
    return cache;
  } catch {
    // First run (or a corrupted file) — start from seed and persist it.
    cache = seedDatabase();
    await persist();
    return cache;
  }
}

async function persist() {
  const snapshot = JSON.stringify(cache, null, 2);
  await fs.mkdir(path.dirname(DB_PATH), { recursive: true });
  await fs.writeFile(DB_PATH, snapshot, "utf8");

  // Record the mtime we just produced so our own write doesn't look like an
  // external change and force a needless re-read.
  try {
    cacheMtime = (await fs.stat(DB_PATH)).mtimeMs;
  } catch {
    cacheMtime = 0;
  }
}

/** Serialise writes so two concurrent requests cannot clobber the file. */
function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeQueue.then(fn, fn);
  writeQueue = run.catch(() => {});
  return run;
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

export const localAdapter: Adapter = {
  async list<T extends Doc>(collection: CollectionName) {
    const db = await load();
    return clone((db[collection] ?? []) as T[]);
  },

  async get<T extends Doc>(collection: CollectionName, id: string) {
    const db = await load();
    const found = (db[collection] ?? []).find((d) => d.id === id);
    return found ? clone(found as T) : null;
  },

  async set<T extends Doc>(collection: CollectionName, doc: T) {
    return enqueue(async () => {
      const db = await load();
      const list = (db[collection] ??= []);
      const index = list.findIndex((d) => d.id === doc.id);
      if (index >= 0) list[index] = doc;
      else list.push(doc);
      await persist();
      return clone(doc);
    });
  },

  async update<T extends Doc>(
    collection: CollectionName,
    id: string,
    patch: Partial<T>,
  ) {
    return enqueue(async () => {
      const db = await load();
      const list = (db[collection] ??= []);
      const index = list.findIndex((d) => d.id === id);
      if (index < 0) throw new Error(`${collection}/${id} not found`);
      const next = { ...list[index], ...patch, id } as T;
      list[index] = next;
      await persist();
      return clone(next);
    });
  },

  async remove(collection: CollectionName, id: string) {
    return enqueue(async () => {
      const db = await load();
      const list = (db[collection] ??= []);
      const index = list.findIndex((d) => d.id === id);
      if (index >= 0) list.splice(index, 1);
      await persist();
    });
  },

  async transact<T extends Doc>(
    collection: CollectionName,
    id: string,
    mutate: (current: T | null) => T | null,
  ) {
    // Node runs this callback without interleaving, and `enqueue` keeps it
    // ordered against other writers, so this is atomic for the local adapter.
    return enqueue(async () => {
      const db = await load();
      const list = (db[collection] ??= []);
      const index = list.findIndex((d) => d.id === id);
      const current = index >= 0 ? (clone(list[index]) as T) : null;

      const next = mutate(current);
      if (next === null) return null;

      if (index >= 0) list[index] = next;
      else list.push(next);
      await persist();
      return clone(next);
    });
  },
};

/** Test/dev helper — wipes the file so the next read re-seeds. */
export async function resetLocalDatabase() {
  cache = null;
  cacheMtime = 0;
  await fs.rm(DB_PATH, { force: true });
}
