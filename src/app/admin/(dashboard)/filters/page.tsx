import { deleteFilterGroupAction, deleteFilterOptionAction } from "@/app/actions/admin";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { FilterGroupForm, FilterOptionForm } from "@/components/admin/filter-forms";
import { Badge } from "@/components/ui/primitives";
import { getCategories } from "@/services/catalog";
import { db } from "@/services/db";
import type { FilterGroup, FilterOption } from "@/types";
import { Trash2 } from "lucide-react";

export const metadata = { title: "Dynamic Filters" };

export default async function AdminFiltersPage() {
  const [groups, options, categories] = await Promise.all([
    db.list<FilterGroup>("filter_groups"),
    db.list<FilterOption>("filter_options"),
    getCategories(true),
  ]);

  const sorted = [...groups].sort((a, b) => a.order - b.order);

  return (
    <>
      <AdminHeader
        title="Dynamic Filters"
        description="Build the storefront filter sidebar. Nothing here is hardcoded."
      />

      <AdminBody className="flex flex-col gap-4">
        <p className="border border-line bg-beige-50 px-4 py-3 text-[11px] leading-relaxed text-muted">
          Each group becomes a block in the catalogue sidebar. Groups sourced from{" "}
          <strong className="text-green-900">Categories</strong> or{" "}
          <strong className="text-green-900">Collections</strong> build their options
          automatically from your taxonomy. A{" "}
          <strong className="text-green-900">Custom</strong> group uses the options you
          define below, and its key becomes a field on every product — so adding a
          group here adds a picker to the product editor with no code change.
        </p>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
          <div className="flex flex-col gap-4">
            {sorted.map((group) => {
              const groupOptions = options
                .filter((o) => o.groupId === group.id)
                .sort((a, b) => a.order - b.order);

              return (
                <Panel
                  key={group.id}
                  title={group.name}
                  description={`key: ${group.slug} · ${group.type} · ${
                    group.source === "static" ? "custom options" : `from ${group.source}`
                  }`}
                  actions={
                    <div className="flex items-center gap-2">
                      {!group.visible && <Badge tone="outline">Hidden</Badge>}
                      <form action={deleteFilterGroupAction}>
                        <input type="hidden" name="id" value={group.id} />
                        <button
                          type="submit"
                          aria-label={`Delete ${group.name}`}
                          className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden />
                        </button>
                      </form>
                    </div>
                  }
                >
                  <div className="flex flex-col gap-4">
                    <FilterGroupForm group={group} categories={categories} />

                    {group.source === "static" && group.type !== "range" && (
                      <div className="border-t border-line pt-4">
                        <p className="mb-2 text-[10px] font-semibold uppercase tracking-luxe text-muted">
                          Options
                        </p>

                        {groupOptions.length > 0 && (
                          <ul className="mb-3 flex flex-wrap gap-1.5">
                            {groupOptions.map((option) => (
                              <li
                                key={option.id}
                                className="flex items-center gap-1.5 border border-line bg-beige-100 px-2 py-1"
                              >
                                {option.colorHex && (
                                  <span
                                    className="h-2.5 w-2.5 rounded-full border border-line"
                                    style={{ backgroundColor: option.colorHex }}
                                    aria-hidden
                                  />
                                )}
                                <span className="text-[10px] text-green-900">
                                  {option.label}
                                </span>
                                <span className="font-mono text-[9px] text-muted">
                                  {option.value}
                                </span>
                                <form action={deleteFilterOptionAction}>
                                  <input type="hidden" name="id" value={option.id} />
                                  <button
                                    type="submit"
                                    aria-label={`Delete ${option.label}`}
                                    className="cursor-pointer text-muted transition-colors hover:text-[--color-danger]"
                                  >
                                    <Trash2 className="h-2.5 w-2.5" aria-hidden />
                                  </button>
                                </form>
                              </li>
                            ))}
                          </ul>
                        )}

                        <FilterOptionForm
                          groupId={group.id}
                          isColor={group.type === "color"}
                          nextOrder={groupOptions.length + 1}
                        />
                      </div>
                    )}
                  </div>
                </Panel>
              );
            })}
          </div>

          <Panel title="New filter group">
            <FilterGroupForm categories={categories} nextOrder={groups.length + 1} />
          </Panel>
        </div>
      </AdminBody>
    </>
  );
}
