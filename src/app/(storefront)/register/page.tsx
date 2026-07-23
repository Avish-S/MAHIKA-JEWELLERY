import { SupabaseAuthForm } from "@/components/auth/supabase-auth-form";
import { RegisterForm } from "@/components/auth/register-form";
import { Container } from "@/components/ui/primitives";
import { PageHeader } from "@/components/layout/page-header";
import { authMode } from "@/lib/config";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Create Account",
  robots: { index: false, follow: false },
};

export default function RegisterPage() {
  return (
    <>
      <PageHeader
        title="Create Account"
        crumbs={[{ href: "/register", label: "Register" }]}
      />
      <Container className="py-12">
        <div className="mx-auto w-full max-w-sm border border-line bg-beige-50 p-6">
          {authMode === "supabase" ? (
            <SupabaseAuthForm mode="register" />
          ) : (
            <RegisterForm />
          )}
          <p className="mt-5 text-center text-[11px] text-muted">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-green-800 underline underline-offset-2 transition-colors hover:text-gold-600"
            >
              Sign in
            </Link>
          </p>
        </div>
      </Container>
    </>
  );
}
