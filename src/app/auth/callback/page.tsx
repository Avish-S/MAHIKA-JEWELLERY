"use client";

import { supabaseBrowser } from "@/lib/supabase/client";
import { AlertCircle } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

/**
 * Google OAuth landing page.
 *
 * Supabase signs the user in via redirect and hands the session back in the
 * URL, which the client SDK picks up automatically (`detectSessionInUrl`). We
 * then perform the same exchange the email/password form does: post the access
 * token to /api/auth/session so the server verifies it and sets the httpOnly
 * cookie that actually authorizes anything.
 */
export default function AuthCallbackPage() {
  return (
    <React.Suspense fallback={<Status>Signing you in…</Status>}>
      <Callback />
    </React.Suspense>
  );
}

function Callback() {
  const router = useRouter();
  const params = useSearchParams();
  const [error, setError] = React.useState("");

  const next = params.get("next");

  React.useEffect(() => {
    let cancelled = false;

    async function run() {
      try {
        const auth = supabaseBrowser().auth;

        // The SDK parses the URL on construction, but that is asynchronous —
        // wait for the resulting session rather than racing it.
        let session = (await auth.getSession()).data.session;

        if (!session) {
          session = await new Promise((resolve) => {
            const timer = setTimeout(() => {
              subscription.unsubscribe();
              resolve(null);
            }, 8000);

            const {
              data: { subscription },
            } = auth.onAuthStateChange((_event, next) => {
              if (next) {
                clearTimeout(timer);
                subscription.unsubscribe();
                resolve(next);
              }
            });
          });
        }

        if (cancelled) return;

        if (!session) {
          setError("Google sign-in did not complete. Please try again.");
          return;
        }

        const res = await fetch("/api/auth/session", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            accessToken: session.access_token,
            name: session.user.user_metadata?.full_name ?? undefined,
          }),
        });
        const data = (await res.json()) as {
          redirect?: string;
          message?: string;
        };

        if (cancelled) return;

        if (!res.ok) {
          setError(data.message ?? "Sign-in failed. Please try again.");
          return;
        }

        const dest =
          next && next.startsWith("/") && !next.startsWith("//")
            ? next
            : (data.redirect ?? "/account");

        router.replace(dest);
        router.refresh();
      } catch {
        if (!cancelled) {
          setError("Sign-in failed. Please try again.");
        }
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [router, next]);

  if (error) {
    return (
      <Status>
        <span className="flex items-center justify-center gap-2 text-[--color-danger]">
          <AlertCircle className="h-4 w-4" aria-hidden />
          {error}
        </span>
        <Link
          href="/login"
          className="mt-4 inline-block text-[10px] uppercase tracking-luxe text-green-700 underline underline-offset-4"
        >
          Back to sign in
        </Link>
      </Status>
    );
  }

  return <Status>Signing you in…</Status>;
}

function Status({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center bg-beige-100 px-6 text-center">
      <p className="font-display text-xl tracking-luxe-wide text-green-900">
        MAHIKA
      </p>
      <div className="mt-4 text-[11px] text-ink-soft">{children}</div>
    </main>
  );
}
