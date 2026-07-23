"use client";

import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { GoogleIcon } from "@/components/ui/social-icons";
import { supabaseBrowser } from "@/lib/supabase/client";
import { AlertCircle, Check } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

/**
 * Supabase Auth form — email/password + Google, shared by the storefront and
 * admin sign-in.
 *
 * Flow: sign in with the Supabase client SDK → get the access token → POST it to
 * /api/auth/session, which verifies it server-side and sets the httpOnly session
 * cookie. The browser never holds the session that authorizes anything, and the
 * role is decided entirely on the server from the verified email.
 *
 * Google uses a redirect (not a popup), so it lands on /auth/callback, which
 * performs the same exchange.
 */
export function SupabaseAuthForm({
  mode,
  next,
}: {
  mode: "login" | "register";
  next?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  async function exchange(accessToken: string, name?: string) {
    const res = await fetch("/api/auth/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ accessToken, name }),
    });
    const data = (await res.json()) as { redirect?: string; message?: string };
    if (!res.ok) throw new Error(data.message ?? "Sign-in failed.");

    // Prefer an explicit, same-site `next`; else the role-based redirect.
    const dest =
      next && next.startsWith("/") && !next.startsWith("//")
        ? next
        : (data.redirect ?? "/account");
    router.push(dest);
    router.refresh();
  }

  async function onEmailSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setNotice("");
    setPending(true);

    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const name = String(form.get("name") ?? "").trim();

    try {
      const auth = supabaseBrowser().auth;

      if (mode === "register") {
        const { data, error: signUpError } = await auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (signUpError) throw signUpError;

        // With "Confirm email" enabled in Supabase there is no session yet —
        // the user must click the link before they can sign in.
        if (!data.session) {
          setPending(false);
          setNotice(
            "Check your inbox to confirm your email address, then sign in.",
          );
          return;
        }

        await exchange(data.session.access_token, name || undefined);
        return;
      }

      const { data, error: signInError } = await auth.signInWithPassword({
        email,
        password,
      });
      if (signInError) throw signInError;
      if (!data.session) throw new Error("Sign-in failed.");

      await exchange(data.session.access_token, name || undefined);
    } catch (err) {
      setError(friendlyError(err));
      setPending(false);
    }
  }

  async function onGoogle() {
    setError("");
    setNotice("");
    setPending(true);
    try {
      const params = next ? `?next=${encodeURIComponent(next)}` : "";
      const { error: oauthError } = await supabaseBrowser().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback${params}`,
        },
      });
      if (oauthError) throw oauthError;
      // On success the browser navigates away; nothing more to do here.
    } catch (err) {
      setError(friendlyError(err));
      setPending(false);
    }
  }

  async function onForgotPassword() {
    setError("");
    const emailInput = document.getElementById("email") as HTMLInputElement | null;
    const email = emailInput?.value?.trim();
    if (!email) {
      setError("Enter your email above first, then tap “Forgot password”.");
      return;
    }
    try {
      await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
    } catch {
      // Deliberately ignored — the message below must not reveal whether the
      // address exists.
    }
    setNotice("If that email has an account, a reset link is on its way.");
  }

  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p
          role="alert"
          className="flex items-start gap-2 border border-[--color-danger]/30 bg-[--color-danger]/8 px-3 py-2.5 text-[11px] text-[--color-danger]"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      {notice && (
        <p className="flex items-start gap-2 border border-green-200 bg-green-50 px-3 py-2.5 text-[11px] text-green-700">
          <Check className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {notice}
        </p>
      )}

      <button
        type="button"
        onClick={onGoogle}
        disabled={pending}
        className="flex h-11 cursor-pointer items-center justify-center gap-2.5 rounded-[2px] border border-line bg-beige-50 text-[11px] font-medium uppercase tracking-luxe text-green-900 transition-colors hover:border-green-700 disabled:opacity-60"
      >
        <GoogleIcon className="h-4 w-4" />
        Continue with Google
      </button>

      <div className="flex items-center gap-3 text-[10px] uppercase tracking-luxe text-muted">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>

      <form onSubmit={onEmailSubmit} className="flex flex-col gap-4">
        {mode === "register" && (
          <Field label="Name" htmlFor="name" required>
            <Input id="name" name="name" autoComplete="name" required />
          </Field>
        )}

        <Field label="Email" htmlFor="email" required>
          <Input id="email" name="email" type="email" autoComplete="email" required />
        </Field>

        <Field label="Password" htmlFor="password" required>
          <Input
            id="password"
            name="password"
            type="password"
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            required
            minLength={mode === "register" ? 6 : undefined}
          />
        </Field>

        <Button type="submit" loading={pending} size="lg" className="w-full">
          {mode === "register" ? "Create Account" : "Sign In"}
        </Button>
      </form>

      {mode === "login" && (
        <button
          type="button"
          onClick={onForgotPassword}
          className="cursor-pointer text-center text-[10px] uppercase tracking-luxe text-muted transition-colors hover:text-green-700"
        >
          Forgot password?
        </button>
      )}
    </div>
  );
}

/** Supabase reports auth failures as messages, so match on those. */
export function friendlyError(err: unknown): string {
  const message = ((err as Error)?.message ?? "").toLowerCase();

  if (message.includes("invalid login credentials")) {
    return "Incorrect email or password.";
  }
  if (message.includes("already registered") || message.includes("already been registered")) {
    return "An account with that email already exists. Try signing in.";
  }
  if (message.includes("password should be at least")) {
    return "Please choose a password of at least 6 characters.";
  }
  if (message.includes("invalid email") || message.includes("unable to validate email")) {
    return "That doesn't look like a valid email address.";
  }
  if (message.includes("email not confirmed")) {
    return "Please confirm your email address first — check your inbox.";
  }
  if (message.includes("rate limit") || message.includes("too many")) {
    return "Too many attempts. Please wait a moment and try again.";
  }

  return (err as Error)?.message || "Something went wrong. Please try again.";
}
