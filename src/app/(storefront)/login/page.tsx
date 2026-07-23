import { SupabaseAuthForm } from "@/components/auth/supabase-auth-form";
import { LoginForm } from "@/components/auth/login-form";
import { Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/layout/page-header";
import { authMode } from "@/lib/config";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false, follow: false },
};

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? params.next : undefined;

  return (
    <>
      <PageHeader title="Sign In" crumbs={[{ href: "/login", label: "Sign in" }]} />
      <Container className="py-12">
        <div className="mx-auto w-full max-w-sm border border-line bg-beige-50 p-6">
          {authMode === "supabase" ? (
            <SupabaseAuthForm mode="login" next={next} />
          ) : (
            <LoginForm next={next} />
          )}
          <p className="mt-5 text-center text-[11px] text-muted">
            New to Mahika?{" "}
            <Link
              href="/register"
              className="text-green-800 underline underline-offset-2 transition-colors hover:text-gold-600"
            >
              Create an account
            </Link>
          </p>
        </div>
      </Container>
    </>
  );
}
