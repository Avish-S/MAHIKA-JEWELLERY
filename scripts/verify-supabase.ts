/**
 * End-to-end Supabase verification.
 *
 *   npm run verify:supabase
 *
 * Checks, in order: credentials, every table, CRUD, the optimistic-concurrency
 * transaction under real concurrency, Storage upload + public read, and Auth
 * admin access. Prints a pass/fail table and exits non-zero on any failure, so
 * it doubles as a pre-deploy gate.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";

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

const TABLES = [
  "users", "products", "categories", "collections", "filter_groups",
  "filter_options", "orders", "coupons", "reviews", "returns",
  "notifications", "settings", "homepage_sections", "navigation",
  "media", "audit_logs", "warehouses", "inventory_logs",
];

const results: { name: string; ok: boolean; detail: string }[] = [];

function record(name: string, ok: boolean, detail = "") {
  results.push({ name, ok, detail });
  console.log(`  ${ok ? "✓" : "✗"} ${name}${detail ? ` — ${detail}` : ""}`);
}

async function check(name: string, fn: () => Promise<string>) {
  try {
    record(name, true, await fn());
  } catch (error) {
    record(name, false, (error as Error).message.split("\n")[0]);
  }
}

async function main() {
  console.log("\nVerifying Supabase…\n");

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    record("credentials", false, "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing");
    return finish();
  }
  record("credentials", true, new URL(url).host);

  const supabase: SupabaseClient = createClient(url, key, {
    auth: { persistSession: false },
  });

  /* ---------------------------------------------------------- tables ---- */
  const missing: string[] = [];
  const counts: Record<string, number> = {};

  for (const table of TABLES) {
    // A `head: true` count returns 204 with no error even for a table that does
    // not exist, so it cannot prove existence. Fetching a row does.
    const { error } = await supabase.from(table).select("id").limit(1);
    if (error) {
      missing.push(table);
      continue;
    }

    const { count } = await supabase
      .from(table)
      .select("id", { count: "exact", head: true });
    counts[table] = count ?? 0;
  }

  record(
    "all 18 tables exist",
    missing.length === 0,
    missing.length ? `missing: ${missing.join(", ")}` : "schema.sql applied",
  );

  if (missing.length === 0) {
    const seeded = ["products", "categories", "warehouses", "settings"]
      .map((t) => `${t}:${counts[t]}`)
      .join("  ");
    record("seed data present", (counts.products ?? 0) > 0, seeded);
  }

  /* ------------------------------------------------------------ CRUD ---- */
  const probeId = `verify_${Date.now()}`;

  await check("insert / read / update / delete", async () => {
    const now = new Date().toISOString();

    const { error: insErr } = await supabase
      .from("audit_logs")
      .insert({ id: probeId, data: { id: probeId, note: "verify" }, updated_at: now });
    if (insErr) throw new Error(insErr.message);

    const { data: read, error: readErr } = await supabase
      .from("audit_logs").select("id, data").eq("id", probeId).maybeSingle();
    if (readErr) throw new Error(readErr.message);
    if (!read) throw new Error("row not found after insert");

    const { error: updErr } = await supabase
      .from("audit_logs")
      .update({ data: { id: probeId, note: "verified" } })
      .eq("id", probeId);
    if (updErr) throw new Error(updErr.message);

    const { error: delErr } = await supabase
      .from("audit_logs").delete().eq("id", probeId);
    if (delErr) throw new Error(delErr.message);

    return "round-trip ok";
  });

  /* --------------------------------------------- concurrent transaction -- */
  await check("atomic stock decrement under concurrency", async () => {
    const id = `verify_stock_${Date.now()}`;
    const now = new Date().toISOString();

    await supabase.from("audit_logs").insert({
      id, data: { id, stock: 100 }, version: 1, updated_at: now,
    });

    // 20 concurrent decrements of 1. With correct optimistic concurrency the
    // final stock must be exactly 80 — a lost update would leave it higher.
    async function decrement() {
      for (let attempt = 0; attempt < 25; attempt++) {
        const { data: row } = await supabase
          .from("audit_logs").select("data, version").eq("id", id).maybeSingle();
        if (!row) throw new Error("probe row vanished");

        const stock = (row.data as { stock: number }).stock - 1;
        const { data: written } = await supabase
          .from("audit_logs")
          .update({ data: { id, stock }, version: row.version + 1 })
          .eq("id", id)
          .eq("version", row.version)
          .select("id");

        if (written && written.length > 0) return;
      }
      throw new Error("could not settle contention");
    }

    await Promise.all(Array.from({ length: 20 }, decrement));

    const { data: final } = await supabase
      .from("audit_logs").select("data").eq("id", id).maybeSingle();
    const stock = (final?.data as { stock: number } | undefined)?.stock;

    await supabase.from("audit_logs").delete().eq("id", id);

    if (stock !== 80) throw new Error(`expected stock 80, got ${stock} (lost update!)`);
    return "20 concurrent writes, no lost updates";
  });

  /* --------------------------------------------------------- storage ---- */
  const bucket = process.env.SUPABASE_BUCKET || "media";

  await check("storage bucket + upload + public read", async () => {
    const store = supabase.storage.from(bucket);
    const name = `verify-${Date.now()}.txt`;
    const body = Buffer.from("mahika storage check");

    const { error: upErr } = await store.upload(name, body, {
      contentType: "text/plain",
      upsert: true,
    });
    if (upErr) throw new Error(upErr.message);

    const { data: pub } = store.getPublicUrl(name);
    const res = await fetch(pub.publicUrl);
    await store.remove([name]);

    if (!res.ok) throw new Error(`public read returned HTTP ${res.status}`);
    return `bucket "${bucket}" public read ok`;
  });

  /* ------------------------------------------------------------ auth ---- */
  await check("auth admin access", async () => {
    const { data, error } = await supabase.auth.admin.listUsers({ perPage: 1 });
    if (error) throw new Error(error.message);
    return `${data.users.length === 0 ? "no" : "existing"} users, admin API reachable`;
  });

  /* ----------------------------------------------------------- config --- */
  const adminEmail = process.env.ADMIN_EMAIL;
  record("ADMIN_EMAIL set", Boolean(adminEmail), adminEmail ?? "not set");
  record(
    "public client config set",
    Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
    "needed for browser sign-in",
  );

  finish();
}

function finish() {
  const failed = results.filter((r) => !r.ok);
  console.log(
    `\n${failed.length === 0 ? "✓ All checks passed." : `✗ ${failed.length} check(s) failed.`}\n`,
  );
  process.exit(failed.length === 0 ? 0 : 1);
}

void main();
