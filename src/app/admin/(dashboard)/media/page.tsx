import { AdminBody, AdminHeader } from "@/components/admin/shell";
import { MediaLibrary } from "@/components/admin/media-library";

export const metadata = { title: "Media Library" };

export default function AdminMediaPage() {
  return (
    <>
      <AdminHeader
        title="Media Library"
        description="Images used across products, banners and sections."
      />
      <AdminBody>
        <MediaLibrary />
      </AdminBody>
    </>
  );
}
