import "server-only";

import { supabase } from "@/lib/supabase/admin";
import type { Adapter, CollectionName, Doc } from "./types";

/**
 * Supabase (Postgres) adapter.
 *
 * Storage shape: one table per collection, each `(id text pk, data jsonb,
 * version bigint, updated_at timestamptz)` — see `supabase/schema.sql`. Keeping
 * the document shape in `jsonb` is deliberate: the domain model is
 * document-oriented (products carry nested images, variants, attributes), and a
 * 1:1 map means nothing above this layer changes when swapping backends.
 *
 * Querying follows the same strategy as the local adapter: fetch and narrow
 * in memory, because the dynamic filter system builds arbitrary attribute
 * predicates that no fixed schema can express. Past a few thousand products
 * this should move to Postgres GIN indexes on `data` or a search index.
 */

/** Rows as stored. `data` always contains `id` too, so reads are a single field. */
interface Row {
  id: string;
  data: Record<string, unknown>;
  version: number;
}

/** Postgres error code for a unique-violation (concurrent insert of same id). */
const UNIQUE_VIOLATION = "23505";

/** How many times `transact` retries a lost optimistic-concurrency race. */
const MAX_TRANSACT_ATTEMPTS = 8;

function rowToDoc<T extends Doc>(row: Pick<Row, "id" | "data">): T {
  return { ...row.data, id: row.id } as T;
}

export const supabaseAdapter: Adapter = {
  async list<T extends Doc>(collection: CollectionName) {
    const { data, error } = await supabase()
      .from(collection)
      .select("id, data");

    if (error) throw new Error(`supabase list ${collection}: ${error.message}`);
    return (data ?? []).map((r) => rowToDoc<T>(r as Row));
  },

  async get<T extends Doc>(collection: CollectionName, id: string) {
    const { data, error } = await supabase()
      .from(collection)
      .select("id, data")
      .eq("id", id)
      .maybeSingle();

    if (error) throw new Error(`supabase get ${collection}/${id}: ${error.message}`);
    return data ? rowToDoc<T>(data as Row) : null;
  },

  async set<T extends Doc>(collection: CollectionName, doc: T) {
    const { error } = await supabase()
      .from(collection)
      .upsert(
        { id: doc.id, data: doc, updated_at: new Date().toISOString() },
        { onConflict: "id" },
      );

    if (error) throw new Error(`supabase set ${collection}/${doc.id}: ${error.message}`);
    return doc;
  },

  async update<T extends Doc>(
    collection: CollectionName,
    id: string,
    patch: Partial<T>,
  ) {
    const client = supabase();

    const { data: existing, error: readError } = await client
      .from(collection)
      .select("id, data")
      .eq("id", id)
      .maybeSingle();

    if (readError)
      throw new Error(`supabase update ${collection}/${id}: ${readError.message}`);
    if (!existing) throw new Error(`${collection}/${id} not found`);

    // Shallow merge, matching the local adapter.
    const next = { ...(existing as Row).data, ...patch, id } as unknown as T;

    const { error } = await client
      .from(collection)
      .update({ data: next, updated_at: new Date().toISOString() })
      .eq("id", id);

    if (error) throw new Error(`supabase update ${collection}/${id}: ${error.message}`);
    return next;
  },

  async remove(collection: CollectionName, id: string) {
    const { error } = await supabase().from(collection).delete().eq("id", id);
    if (error) throw new Error(`supabase remove ${collection}/${id}: ${error.message}`);
  },

  /**
   * Atomic read-modify-write.
   *
   * PostgREST has no interactive transactions, so this uses **optimistic
   * concurrency**: read the row with its `version`, compute the next value, then
   * write it back guarded by `WHERE version = <the value we read>`. A concurrent
   * writer bumps the version first, our update matches zero rows, and we retry
   * with fresh data. That preserves the guarantee checkout depends on — two
   * simultaneous orders can never both decrement the same stock (Spec Doc 3B
   * §Inventory Engine).
   */
  async transact<T extends Doc>(
    collection: CollectionName,
    id: string,
    mutate: (current: T | null) => T | null,
  ) {
    const client = supabase();

    for (let attempt = 0; attempt < MAX_TRANSACT_ATTEMPTS; attempt++) {
      const { data: row, error: readError } = await client
        .from(collection)
        .select("id, data, version")
        .eq("id", id)
        .maybeSingle();

      if (readError)
        throw new Error(`supabase transact ${collection}/${id}: ${readError.message}`);

      const current = row ? rowToDoc<T>(row as Row) : null;
      const next = mutate(current);
      if (next === null) return null;

      const now = new Date().toISOString();

      if (!row) {
        // Creating: a unique violation means someone inserted it first, so retry
        // and let `mutate` see the row that actually won.
        const { error } = await client
          .from(collection)
          .insert({ id, data: next, version: 1, updated_at: now });

        if (!error) return next;
        if (error.code === UNIQUE_VIOLATION) continue;
        throw new Error(`supabase transact ${collection}/${id}: ${error.message}`);
      }

      const version = (row as Row).version;

      const { data: written, error } = await client
        .from(collection)
        .update({ data: next, version: version + 1, updated_at: now })
        .eq("id", id)
        .eq("version", version)
        .select("id");

      if (error)
        throw new Error(`supabase transact ${collection}/${id}: ${error.message}`);

      // A row came back → we won the race. Zero rows → someone else wrote
      // between our read and write; loop and recompute against their value.
      if (written && written.length > 0) return next;
    }

    throw new Error(
      `supabase transact ${collection}/${id}: contention did not settle after ${MAX_TRANSACT_ATTEMPTS} attempts`,
    );
  },
};
