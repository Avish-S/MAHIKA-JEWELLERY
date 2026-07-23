import { AdminSidebar } from "@/components/admin/sidebar";
import { getCurrentUser, isAdmin } from "@/services/auth";
import { getSettings } from "@/services/cms";
import { redirect } from "next/navigation";

/**
 * The real authorization boundary (Spec Doc 3A §Security: role-based access).
 *
 * `proxy.ts` only checks that a session cookie is present — an optimistic gate
 * to save a round trip. This verifies the session AND that the account is
 * actually the configured admin (email-matched, not just a stored role) before
 * any admin data is fetched.
 */
export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();

  if (!user) redirect("/admin/login");

  if (!(await isAdmin())) {
    // Signed in, but not the admin — send them somewhere they belong rather than
    // to a login form they have already satisfied.
    redirect("/account");
  }

  const settings = await getSettings();

  return (
    <div className="flex min-h-dvh bg-beige-200">
      <AdminSidebar brand={settings.brand.name} user={user} />
      <div className="flex min-w-0 flex-1 flex-col">{children}</div>
    </div>
  );
}
