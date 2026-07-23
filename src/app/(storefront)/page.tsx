import { SectionRenderer } from "@/components/home/section-renderer";
import { getHomepageSections, getSettings } from "@/services/cms";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: settings.seo.title ?? settings.brand.name,
    description: settings.seo.description,
    keywords: settings.seo.keywords,
  };
}

/**
 * The homepage renders whatever the CMS says, in whatever order it says. There
 * is deliberately no section hardcoded here — reordering or hiding a block in
 * the admin homepage builder is the only way this page changes.
 */
export default async function HomePage({
  searchParams,
}: PageProps<"/">) {
  const params = await searchParams;
  const sections = await getHomepageSections();

  return (
    <>
      {sections.map((section) => (
        <SectionRenderer
          key={section.id}
          section={section}
          searchParams={params}
        />
      ))}
    </>
  );
}
