import "server-only";

import { isAdminEmail } from "@/lib/config";
import { auditCreate, auditUpdate, db, newId } from "./db";
import type { User, UserRole } from "@/types";
import crypto from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";

/** The role an email is entitled to. Admin is granted to exactly one address. */
function roleForEmail(email?: string | null): UserRole {
  return isAdminEmail(email) ? "admin" : "customer";
}

/**
 * Authentication & session management (Spec Doc 3A §Authentication).
 *
 * Two modes, chosen by whether Supabase is configured:
 *
 *  - supabase — the client signs in with Supabase Auth (email/password or
 *    Google) and posts its access token here; we verify it server-side and then
 *    mint our *own* signed session cookie.
 *
 *  - local — email/password verified against the `users` collection with
 *    scrypt-hashed passwords, session carried in an HMAC-signed cookie. This
 *    exists so the Admin CMS is usable before the Supabase project is created;
 *    it is refused in production unless an explicit secret is set.
 *
 * Both modes converge on the same session cookie, so `getCurrentUser` has a
 * single code path and costs no network call per request. Supabase Auth is the
 * identity provider; the role is always derived here, server-side, from the
 * verified email — never from anything the client sends.
 */

const SESSION_COOKIE = "mahika_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 5; // 5 days

/* ----------------------------------------------------------- password ---- */

const KEY_LEN = 64;

export function hashPassword(password: string) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, KEY_LEN).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;

  const candidate = crypto.scryptSync(password, salt, KEY_LEN);
  const expected = Buffer.from(hash, "hex");

  // Constant-time compare — a plain === here leaks the hash a byte at a time.
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

/* -------------------------------------------------------- local token ---- */

function authSecret() {
  const secret = process.env.AUTH_SECRET;

  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "AUTH_SECRET must be set in production. Generate one with: openssl rand -hex 32",
      );
    }
    // Dev-only fallback so the app boots on a fresh clone with no .env.
    return "mahika-development-only-secret";
  }

  return secret;
}

function sign(payload: string) {
  return crypto.createHmac("sha256", authSecret()).update(payload).digest("hex");
}

function createLocalToken(userId: string) {
  const expires = Date.now() + SESSION_MAX_AGE * 1000;
  const payload = `${userId}.${expires}`;
  return `${payload}.${sign(payload)}`;
}

function readLocalToken(token: string): { userId: string } | null {
  const parts = token.split(".");
  if (parts.length !== 3) return null;

  const [userId, expires, signature] = parts;
  const payload = `${userId}.${expires}`;

  const expected = sign(payload);
  if (
    signature.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return null;
  }

  if (Number(expires) < Date.now()) return null;

  return { userId };
}

/* ----------------------------------------------------------- sessions ---- */

async function setSessionCookie(value: string) {
  const store = await cookies();
  store.set(SESSION_COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

/** Sign in with email + password (local mode). */
export async function signInLocal(email: string, password: string) {
  const users = await db.list<User & { passwordHash?: string }>("users");
  const user = users.find(
    (u) => u.email.toLowerCase() === email.trim().toLowerCase(),
  );

  // Same message either way — distinguishing them tells an attacker which
  // addresses are registered.
  if (!user?.passwordHash || !verifyPassword(password, user.passwordHash)) {
    return { ok: false as const, error: "Incorrect email or password." };
  }

  await setSessionCookie(createLocalToken(user.id));
  return { ok: true as const, user };
}

/**
 * Exchange a verified Supabase access token for a session cookie.
 *
 * This is the trust boundary for Supabase Auth: the browser proves who it is by
 * signing in with Supabase (email/password or Google) and handing us its access
 * token; we verify that token server-side with the service-role client, and
 * only then mint a session cookie.
 *
 * The role is derived *here*, server-side, from the verified email against
 * ADMIN_EMAIL — never from anything the client sends. A customer therefore can
 * never obtain the admin role, and the admin gets it automatically on sign-in.
 *
 * Returns whether this was a first-time sign-up, so the caller can send the
 * welcome email exactly once.
 */
export async function signInWithAccessToken(
  accessToken: string,
  displayName?: string,
) {
  const { supabase } = await import("@/lib/supabase/admin");

  // Verifies the JWT signature and expiry against the Supabase project.
  const { data, error } = await supabase().auth.getUser(accessToken);
  if (error || !data.user) {
    return { ok: false as const, error: "Could not verify your sign-in." };
  }

  const authUser = data.user;
  const email = (authUser.email ?? "").toLowerCase();
  const role = roleForEmail(email);

  const existing = await db.get<User>("users", authUser.id);
  const isNewUser = !existing;

  const metaName =
    typeof authUser.user_metadata?.full_name === "string"
      ? authUser.user_metadata.full_name
      : typeof authUser.user_metadata?.name === "string"
        ? authUser.user_metadata.name
        : undefined;

  const name =
    displayName?.trim() ||
    existing?.name ||
    metaName ||
    email.split("@")[0] ||
    "Customer";

  if (isNewUser) {
    await db.set<User>("users", {
      id: authUser.id,
      email,
      name,
      role,
      addresses: [],
      wishlist: [],
      ...auditCreate(authUser.id),
    });
  } else if (existing.role !== role || existing.name !== name) {
    // Re-assert the role every sign-in so it can never drift from the email.
    await db.update<User>("users", authUser.id, { role, name, ...auditUpdate() });
  }

  await setSessionCookie(createLocalToken(authUser.id));

  const user = await db.get<User>("users", authUser.id);
  return { ok: true as const, isNewUser, user: user! };
}

/**
 * Generate a branded password-reset link (supabase mode).
 *
 * We generate the link with the admin API rather than calling
 * `resetPasswordForEmail`, so the email is sent by Resend in Mahika's branding
 * instead of Supabase's default template.
 */
export async function generatePasswordReset(email: string) {
  const { supabase } = await import("@/lib/supabase/admin");
  const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

  const { data, error } = await supabase().auth.admin.generateLink({
    type: "recovery",
    email,
    options: { redirectTo: `${site}/reset-password` },
  });

  if (error || !data.properties?.action_link) {
    throw new Error(error?.message ?? "Could not generate a reset link.");
  }

  return data.properties.action_link;
}

/**
 * The current user, or null. Wrapped in React `cache` so the many components
 * that ask per request share one lookup.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  // One cookie format for both auth modes: an HMAC-signed token we issue
  // ourselves. Supabase sign-in converts its access token into this cookie once,
  // at /api/auth/session, so reading the session here costs no network call.
  const parsed = readLocalToken(token);
  if (!parsed) return null;

  return db.get<User>("users", parsed.userId);
});

/**
 * Admin authorization — defense in depth.
 *
 * Requires the stored role to be admin/staff AND (for the admin role) the email
 * to match ADMIN_EMAIL. So even if a stored role were somehow tampered with, an
 * account whose email isn't the configured admin can never pass as admin. Staff
 * is a separate, email-independent role for future team members.
 */
export async function isAdmin() {
  const user = await getCurrentUser();
  if (!user) return false;
  if (user.role === "staff") return true;
  return user.role === "admin" && isAdminEmail(user.email);
}

/* ----------------------------------------------------------- bootstrap --- */

/**
 * Ensures an admin account exists so a fresh install can reach the CMS.
 * Credentials come from env; the password is never written in plaintext.
 */
export async function ensureAdminUser() {
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return null;

  const users = await db.list<User & { passwordHash?: string }>("users");
  const existing = users.find(
    (u) => u.email.toLowerCase() === email.toLowerCase(),
  );
  if (existing) return existing;

  const user = {
    id: newId("usr"),
    email,
    name: "Administrator",
    role: roleForEmail(email),
    addresses: [],
    wishlist: [],
    passwordHash: hashPassword(password),
    ...auditCreate("system"),
  };

  await db.set("users", user);
  return user;
}

/** Register a customer (local mode). */
export async function registerLocal(
  name: string,
  email: string,
  password: string,
) {
  const users = await db.list<User>("users");
  if (users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
    return { ok: false as const, error: "An account with that email already exists." };
  }

  const user = {
    id: newId("usr"),
    email: email.trim().toLowerCase(),
    name: name.trim(),
    role: "customer" as const,
    addresses: [],
    wishlist: [],
    passwordHash: hashPassword(password),
    ...auditCreate(),
  };

  await db.set("users", user);
  await setSessionCookie(createLocalToken(user.id));

  return { ok: true as const, user };
}
