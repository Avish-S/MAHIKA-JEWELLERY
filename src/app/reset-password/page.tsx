"use client";

import { friendlyError } from "@/components/auth/supabase-auth-form";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { supabaseBrowser } from "@/lib/supabase/client";
import { AlertCircle, Check } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

/**
 * Password reset landing page.
 *
 * The branded Resend email links here with a Supabase recovery token in the
 * URL. The client SDK turns that into a short-lived session, which is only good
 * for setting a new password — the user still has to sign in afterwards, so no
 * session cookie is minted here.
 */
export default function ResetPasswordPage() {
  const router = useRouter();
  const [ready, setReady] = React.useState(false);
  const [error, setError] = React.useState("");
  const [done, setDone] = React.useState(false);
  const [pending, setPending] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    const auth = supabaseBrowser().auth;

    async function check() {
      const session = (await auth.getSession()).data.session;
      if (cancelled) return;

      if (session) {
        setReady(true);
        return;
      }

      // The recovery token may still be being parsed out of the URL.
      const {
        data: { subscription },
      } = auth.onAuthStateChange((_event, next) => {
        if (next && !cancelled) {
          setReady(true);
          subscription.unsubscribe();
        }
      });

      setTimeout(() => {
        if (!cancelled) {
          subscription.unsubscribe();
          setError((prev) =>
            prev ||
            "This reset link is invalid or has expired. Request a new one from the sign-in page.",
          );
        }
      }, 8000);
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const form = new FormData(event.currentTarget);
    const password = String(form.get("password"));
    const confirm = String(form.get("confirm"));

    if (password !== confirm) {
      setError("Those passwords don’t match.");
      return;
    }

    setPending(true);
    try {
      const { error: updateError } = await supabaseBrowser().auth.updateUser({
        password,
      });
      if (updateError) throw updateError;

      // Force a fresh sign-in with the new password.
      await supabaseBrowser().auth.signOut();
      setDone(true);
      setTimeout(() => router.push("/login"), 2500);
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setPending(false);
    }
  }

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-beige-100 px-6">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="block text-center font-display text-xl tracking-luxe-wide text-green-900"
        >
          MAHIKA
        </Link>
        <h1 className="mt-6 text-center text-2xl text-green-900">
          Choose a new password
        </h1>

        <div className="mt-6 border border-line bg-beige-50 p-6">
          {done ? (
            <p className="flex items-start gap-2 text-[11px] text-green-700">
              <Check className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
              Password updated. Taking you to sign in…
            </p>
          ) : (
            <form onSubmit={onSubmit} className="flex flex-col gap-4">
              {error && (
                <p
                  role="alert"
                  className="flex items-start gap-2 border border-[--color-danger]/30 bg-[--color-danger]/8 px-3 py-2.5 text-[11px] text-[--color-danger]"
                >
                  <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                  {error}
                </p>
              )}

              <Field label="New password" htmlFor="password" required>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  disabled={!ready}
                />
              </Field>

              <Field label="Confirm password" htmlFor="confirm" required>
                <Input
                  id="confirm"
                  name="confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  disabled={!ready}
                />
              </Field>

              <Button
                type="submit"
                loading={pending}
                disabled={!ready}
                size="lg"
                className="w-full"
              >
                Update Password
              </Button>
            </form>
          )}
        </div>

        <p className="mt-4 text-center text-[10px] uppercase tracking-luxe text-muted">
          <Link href="/login" className="transition-colors hover:text-green-700">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
