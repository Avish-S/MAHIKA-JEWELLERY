import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Mahika Admin" },
  robots: { index: false, follow: false },
};

// Admin is session- and database-driven throughout — always render on demand,
// and never prerender against the database at build time.
export const dynamic = "force-dynamic";

/**
 * Intentionally thin. The auth check lives in the (dashboard) route group so
 * that /admin/login — which must stay reachable while signed out — does not
 * inherit it and redirect to itself forever.
 */
export default function AdminRootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
