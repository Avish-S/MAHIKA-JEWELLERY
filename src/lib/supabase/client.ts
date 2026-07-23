"use client";

import { supabaseConfig } from "@/lib/config";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Browser Supabase client, using the anon key.
 *
 * Its only job is authentication — signing in with email/password or Google and
 * producing an access token that the server verifies. It never reads or writes
 * application data: every table has RLS enabled with no policies, so the anon
 * key can see nothing. All data access is server-authoritative.
 */

let client: SupabaseClient | null = null;

export function supabaseBrowser(): SupabaseClient {
  if (client) return client;

  const { url, anonKey } = supabaseConfig;
  if (!url || !anonKey) {
    throw new Error(
      "Supabase is not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY.",
    );
  }

  client = createClient(url, anonKey, {
    auth: {
      // The server session is the source of truth; we only need the token long
      // enough to exchange it for our own httpOnly cookie.
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });

  return client;
}
