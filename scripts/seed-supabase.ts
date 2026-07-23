/**
 * Seeds the Supabase database with the starter catalogue and CMS content.
 *
 *   npm run seed:supabase         # only fills empty tables (safe to re-run)
 *   npm run seed:supabase -- --force   # overwrites existing rows
 *
 * Run `supabase/schema.sql` in the Supabase SQL editor first — this script
 * writes rows, it does not create tables.
 */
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
} from "../src/data/seed";
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

/** Minimal .env.local reader so the script needs no extra dependency. */
function loadEnv() {
  const file = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(file)) return;

  for (const raw of fs.readFileSync(file, "utf8").split("\n")) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;

    const eq = line.indexOf("=");
    if (eq < 0) continue;

    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!process.env[key]) process.env[key] = value;
  }
}

loadEnv();

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error(
    "\n✗ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.\n",
  );
  process.exit(1);
}

const force = process.argv.includes("--force");
const supabase = createClient(url, key, {
  auth: { persistSession: false },
});

interface Doc {
  id: string;
}

const COLLECTIONS: { table: string; rows: Doc[] }[] = [
  { table: "categories", rows: categories },
  { table: "warehouses", rows: warehouses },
  { table: "collections", rows: collections },
  { table: "filter_groups", rows: filterGroups },
  { table: "filter_options", rows: filterOptions },
  { table: "products", rows: products },
  { table: "reviews", rows: reviews },
  { table: "coupons", rows: coupons },
  { table: "homepage_sections", rows: homepageSections },
  { table: "settings", rows: [settings] },
  { table: "navigation", rows: [navigation] },
];

async function seedTable(table: string, rows: Doc[]) {
  const { count, error: countError } = await supabase
    .from(table)
    .select("id", { count: "exact", head: true });

  if (countError) {
    throw new Error(
      `${table}: ${countError.message}\n   Did you run supabase/schema.sql?`,
    );
  }

  if ((count ?? 0) > 0 && !force) {
    console.log(`  · ${table.padEnd(18)} skipped (${count} existing rows)`);
    return;
  }

  const now = new Date().toISOString();
  const payload = rows.map((row) => ({
    id: row.id,
    data: row,
    updated_at: now,
  }));

  // Batched so a large catalogue doesn't exceed the request size limit.
  const BATCH = 100;
  for (let i = 0; i < payload.length; i += BATCH) {
    const { error } = await supabase
      .from(table)
      .upsert(payload.slice(i, i + BATCH), { onConflict: "id" });

    if (error) throw new Error(`${table}: ${error.message}`);
  }

  console.log(`  ✓ ${table.padEnd(18)} ${payload.length} rows`);
}

async function main() {
  console.log(`\nSeeding Supabase${force ? " (force overwrite)" : ""}…\n`);

  for (const { table, rows } of COLLECTIONS) {
    await seedTable(table, rows);
  }

  console.log("\n✓ Seed complete.\n");
}

main().catch((error: unknown) => {
  console.error(`\n✗ ${(error as Error).message}\n`);
  process.exit(1);
});
