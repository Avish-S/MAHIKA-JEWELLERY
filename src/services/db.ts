import "server-only";

import { dataBackend } from "@/lib/config";
import { localAdapter } from "./adapters/local";
import { supabaseAdapter } from "./adapters/supabase";
import type { Adapter } from "./adapters/types";

/**
 * The single storage entry point. Everything server-side reads and writes
 * through `db` — swapping backends is a one-line env change.
 */
export const db: Adapter =
  dataBackend === "supabase" ? supabaseAdapter : localAdapter;

export const activeBackend = dataBackend;

export type { CollectionName } from "./adapters/types";

/** Audit stamp applied on every create. */
export function auditCreate(userId?: string | null) {
  const now = new Date().toISOString();
  return { createdAt: now, updatedAt: now, createdBy: userId ?? null };
}

/** Audit stamp applied on every update. */
export function auditUpdate() {
  return { updatedAt: new Date().toISOString() };
}

/** Short, collision-resistant id for documents we create ourselves. */
export function newId(prefix: string) {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now().toString(36)}${rand}`;
}
