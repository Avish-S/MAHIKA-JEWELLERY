import {
  addSectionAction,
  deleteSectionAction,
  toggleSectionAction,
} from "@/app/actions/admin";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { SectionReorder } from "@/components/admin/section-reorder";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { getHomepageSections } from "@/services/cms";
import { ExternalLink, Plus } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Homepage Builder" };

const SECTION_TYPES = [
  { value: "hero", label: "Hero carousel" },
  { value: "trust_badges", label: "Trust badges" },
  { value: "category_rail", label: "Category rail" },
  { value: "product_grid", label: "Product grid + filters" },
  { value: "feature_strip", label: "Feature strip" },
  { value: "promo_tiles", label: "Promotional tiles" },
  { value: "testimonials", label: "Testimonials" },
  { value: "newsletter", label: "Newsletter" },
  { value: "rich_text", label: "Rich text" },
];

export default async function HomepageBuilderPage() {
  const sections = await getHomepageSections(true);

  return (
    <>
      <AdminHeader
        title="Homepage Builder"
        description="Reorder, rename, hide or remove any section of the homepage."
        actions={
          <Button asChild size="sm" variant="outline">
            <Link href="/" target="_blank">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden />
              Preview
            </Link>
          </Button>
        }
      />

      <AdminBody className="flex flex-col gap-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
          <Panel
            title="Sections"
            description="Drag to reorder — the storefront follows this order exactly."
          >
            <SectionReorder
              sections={sections.map((s) => ({
                id: s.id,
                name: s.name,
                type: s.type,
                visible: s.visible,
              }))}
              toggleAction={toggleSectionAction}
              deleteAction={deleteSectionAction}
            />
          </Panel>

          <div className="flex flex-col gap-4">
            <Panel title="Add a section">
              <form action={addSectionAction} className="flex flex-col gap-3">
                <Select name="type" defaultValue="rich_text" aria-label="Section type">
                  {SECTION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Select>
                <Button type="submit" size="sm" className="w-full">
                  <Plus className="h-3.5 w-3.5" aria-hidden />
                  Add Section
                </Button>
                <p className="text-[10px] leading-relaxed text-muted">
                  New sections are created hidden so nothing half-built goes live.
                  Fill it in, then toggle it visible.
                </p>
              </form>
            </Panel>

            <Panel title="How this works">
              <p className="text-[10px] leading-relaxed text-muted">
                The homepage renders whatever is listed here, in this order. There
                is no hardcoded section — hiding one removes it from the live site
                immediately, and reordering here reorders the storefront.
              </p>
            </Panel>
          </div>
        </div>
      </AdminBody>
    </>
  );
}
