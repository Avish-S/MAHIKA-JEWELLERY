/**
 * Runtime configuration (Spec Doc 3A §Architecture).
 *
 * The app is designed to run *before* the Supabase project exists: when these
 * variables are absent the data layer falls back to the local JSON adapter (see
 * src/services/adapters/local.ts) and auth falls back to scrypt passwords. Drop
 * the real values into .env.local and the app switches to Supabase with no code
 * change.
 */

/** Browser-visible Supabase config — safe to expose (RLS denies everything). */
export const supabaseConfig = {
  url: process.env.NEXT_PUBLIC_SUPABASE_URL,
  anonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
};

/** True when the browser client can sign users in. */
export const isSupabaseConfigured = Boolean(
  supabaseConfig.url && supabaseConfig.anonKey,
);

/**
 * True when the server holds the service-role key (reads/writes + auth admin).
 *
 * A cheap env-presence check with no I/O, because this module is imported by
 * client components too. On the client these server-only vars are `undefined`,
 * so this is always `false` there — which is correct, since the browser never
 * uses the service-role key.
 */
export const isSupabaseAdminConfigured = Boolean(
  process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY,
);

/**
 * Which backend the data layer uses. Supabase requires the service-role key on
 * the server: without it we cannot write, so we stay on the local adapter.
 */
export const dataBackend: "supabase" | "local" = isSupabaseAdminConfigured
  ? "supabase"
  : "local";

/**
 * How users authenticate.
 *
 *  - `supabase` — the browser signs in with Supabase Auth (email/password or
 *    Google) and posts its access token to /api/auth/session, which verifies it
 *    server-side and mints our own signed session cookie. Requires BOTH the
 *    public config (to sign in) and the service-role key (to verify).
 *  - `local` — a keyless-dev fallback: scrypt password + signed cookie.
 *
 * NOTE: `isSupabaseAdminConfigured` reads server-only env, so this value is only
 * accurate on the server. Client components must receive it as a prop, never
 * import it directly.
 */
export const authMode: "supabase" | "local" =
  isSupabaseConfigured && isSupabaseAdminConfigured ? "supabase" : "local";

/** The single email granted admin access. */
export const adminEmail = (process.env.ADMIN_EMAIL ?? "").trim().toLowerCase();

/** True if the given email is the configured admin. */
export function isAdminEmail(email?: string | null) {
  return Boolean(email && adminEmail && email.trim().toLowerCase() === adminEmail);
}
