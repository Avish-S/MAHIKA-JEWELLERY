import { AdminBody, AdminHeader } from "@/components/admin/shell";
import { SectionEditor } from "@/components/admin/section-editor";
import { Button } from "@/components/ui/button";
import { getSection } from "@/services/cms";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata = { title: "Edit Section" };

export default async function SectionEditorPage({
  params,
}: PageProps<"/admin/homepage/[id]">) {
  const { id } = await params;
  const section = await getSection(id);

  if (!section) notFound();

  return (
    <>
      <AdminHeader
        title={section.name}
        description={`Section type: ${section.type}`}
        actions={
          <Button asChild size="sm" variant="ghost">
            <Link href="/admin/homepage">Back</Link>
          </Button>
        }
      />

      <AdminBody>
        <SectionEditor section={section} />
      </AdminBody>
    </>
  );
}
