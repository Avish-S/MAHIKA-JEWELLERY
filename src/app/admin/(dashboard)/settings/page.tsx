import { AdminBody, AdminHeader } from "@/components/admin/shell";
import { SettingsForm } from "@/components/admin/settings-form";
import { getSettings } from "@/services/cms";

export const metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const settings = await getSettings();

  return (
    <>
      <AdminHeader
        title="Settings"
        description="Branding, tax, shipping, returns and everything else the storefront reads."
      />
      <AdminBody>
        <SettingsForm settings={settings} />
      </AdminBody>
    </>
  );
}
