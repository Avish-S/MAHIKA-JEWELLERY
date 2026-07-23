import { SupabaseAuthForm } from "@/components/auth/supabase-auth-form";
import { LoginForm } from "@/components/auth/login-form";
import { authMode } from "@/lib/config";
import { getSettings } from "@/services/cms";
import { activeBackend } from "@/services/db";
import type { Metadata } from "next";
import { Info } from "lucide-react";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: { index: false, follow: false },
};

export default async function AdminLoginPage({
  searchParams,
}: PageProps<"/admin/login">) {
  const params = await searchParams;
  const settings = await getSettings();
  const next = typeof params.next === "string" ? params.next : undefined;

  const hasEnvAdmin = Boolean(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-green-900 px-4 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-6 flex flex-col items-center gap-1">
          <span className="font-display text-3xl tracking-luxe-wide text-beige-100">
            {settings.brand.name.split(" ")[0].toUpperCase()}
          </span>
          <span className="text-[9px] uppercase tracking-luxe-wide text-gold-400">
            Admin Console
          </span>
        </div>

        <div className="border border-line bg-beige-50 p-6 shadow-pop">
          <h1 className="mb-1 text-xl text-green-900">Sign in</h1>
          <p className="mb-5 text-[11px] text-muted">
            {authMode === "supabase"
              ? "Sign in with the owner account to manage the store."
              : "Manage products, orders and the storefront."}
          </p>

          {authMode === "supabase" ? (
            <SupabaseAuthForm mode="login" next={next ?? "/admin"} />
          ) : (
            <LoginForm next={next ?? "/admin"} />
          )}

          {authMode === "supabase" && (
            <p className="mt-5 flex items-start gap-2 border border-gold-500/30 bg-gold-500/8 px-3 py-2.5 text-[10px] leading-relaxed text-green-900">
              <Info className="mt-px h-3 w-3 shrink-0 text-gold-600" aria-hidden />
              <span>
                Only the account matching{" "}
                <code className="font-mono text-[9px]">ADMIN_EMAIL</code> can access
                the admin. Any other sign-in is treated as a customer.
              </span>
            </p>
          )}

          {authMode === "local" && !hasEnvAdmin && (
            <p className="mt-5 flex items-start gap-2 border border-gold-500/30 bg-gold-500/8 px-3 py-2.5 text-[10px] leading-relaxed text-green-900">
              <Info className="mt-px h-3 w-3 shrink-0 text-gold-600" aria-hidden />
              <span>
                No admin account exists yet. Set{" "}
                <code className="font-mono text-[9px]">ADMIN_EMAIL</code> and{" "}
                <code className="font-mono text-[9px]">ADMIN_PASSWORD</code> in{" "}
                <code className="font-mono text-[9px]">.env.local</code>, then sign
                in to create it.
              </span>
            </p>
          )}
        </div>

        <p className="mt-4 text-center text-[10px] text-beige-300/50">
          Auth:{" "}
          <span className="text-gold-400">
            {authMode === "supabase" ? "Supabase" : "Local (no keys yet)"}
          </span>{" "}
          · Data:{" "}
          <span className="text-gold-400">
            {activeBackend === "supabase" ? "Supabase" : "Local"}
          </span>
        </p>
      </div>
    </main>
  );
}
