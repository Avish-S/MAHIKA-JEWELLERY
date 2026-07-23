"use client";

import { isSupabaseConfigured } from "@/lib/config";
import { cn } from "@/lib/utils";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

/**
 * Signs the user out in both places that matter: the server session cookie
 * (the source of truth for authorization) and the Supabase client SDK (so the
 * browser doesn't keep a cached Supabase session around). Works in local mode
 * too — there it simply clears the cookie.
 */
export function SignOutButton({
  className,
  children,
  withIcon = true,
}: {
  className?: string;
  children?: React.ReactNode;
  withIcon?: boolean;
}) {
  const router = useRouter();
  const [pending, setPending] = React.useState(false);

  async function signOut() {
    setPending(true);
    try {
      if (isSupabaseConfigured) {
        try {
          const { supabaseBrowser } = await import("@/lib/supabase/client");
          await supabaseBrowser().auth.signOut();
        } catch {
          // Supabase may not be initialised (e.g. local mode); ignore.
        }
      }
      await fetch("/api/auth/signout", { method: "POST" });
    } finally {
      router.push("/");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      className={cn("cursor-pointer disabled:opacity-60", className)}
    >
      {withIcon && <LogOut className="h-3 w-3" aria-hidden />}
      {children ?? "Sign out"}
    </button>
  );
}
