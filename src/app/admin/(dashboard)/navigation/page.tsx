import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { JsonEditor } from "@/components/admin/json-editor";
import { saveFooterAction, saveNavigationAction } from "@/app/actions/admin";
import { getSettings } from "@/services/cms";
import { db } from "@/services/db";
import type { Navigation } from "@/types";

export const metadata = { title: "Navigation & Footer" };

export default async function AdminNavigationPage() {
  // The raw document, not the pruned one getNavigation() returns — hidden items
  // must stay visible to the editor.
  const [nav, settings] = await Promise.all([
    db.get<Navigation>("navigation", "main"),
    getSettings(),
  ]);

  return (
    <>
      <AdminHeader
        title="Navigation & Footer"
        description="The header menu and footer link columns."
      />

      <AdminBody className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel
          title="Header menu"
          description="Each item may have children, which render as a dropdown."
        >
          <JsonEditor
            action={saveNavigationAction}
            name="items"
            value={nav?.items ?? []}
            hint={`Shape: { id, label, href, order, visible, children?: [...] }`}
            submitLabel="Save Navigation"
          />
        </Panel>

        <Panel
          title="Footer columns"
          description="Link columns shown beside the brand blurb."
        >
          <JsonEditor
            action={saveFooterAction}
            name="footerColumns"
            value={settings.footerColumns}
            hint={`Shape: { id, heading, order, links: [{ id, label, href, order }] }`}
            submitLabel="Save Footer"
          />
        </Panel>
      </AdminBody>
    </>
  );
}
