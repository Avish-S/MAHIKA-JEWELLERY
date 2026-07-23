import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Server-side Supabase client, authenticated with the **service role** key.
 *
 * This key bypasses Row Level Security, so it must never reach the browser —
 * hence `server-only` and the non-public env var name. All storefront and admin
 * writes go through the server (server actions / route handlers), matching the
 * "server-authoritative" rule the rest of the app is built on.
 */

let client: SupabaseClient | null = null;

export function supabase(): SupabaseClient {
  if (client) return client;

  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local.",
    );
  }

  client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    // The data layer talks to plain tables in the public schema.
    db: { schema: "public" },
  });

  return client;
}

/** Bucket used by the Media Library for admin uploads. */
export const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || "media";
