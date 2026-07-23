import { deleteCategoryAction, deleteCollectionAction } from "@/app/actions/admin";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { CategoryForm, CollectionForm } from "@/components/admin/taxonomy-forms";
import { Badge } from "@/components/ui/primitives";
import { getCategories, getCollections, queryProducts } from "@/services/catalog";
import { Trash2 } from "lucide-react";

export const metadata = { title: "Categories & Collections" };

export default async function AdminCategoriesPage() {
  const [categories, collections] = await Promise.all([
    getCategories(true),
    getCollections(true),
  ]);

  // Real counts — the owner needs to know what's in use before deleting.
  const withCounts = await Promise.all(
    categories.map(async (c) => ({
      category: c,
      count: (await queryProducts({ categorySlug: c.slug, status: "any", perPage: 1 }))
        .total,
    })),
  );

  return (
    <>
      <AdminHeader
        title="Categories & Collections"
        description="Your taxonomy. Categories are the primary structure; collections are curated edits."
      />

      <AdminBody className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* Categories */}
        <div className="flex flex-col gap-4">
          <Panel title="Categories" description={`${categories.length} total`}>
            <ul className="flex flex-col gap-2">
              {withCounts.map(({ category, count }) => (
                <li
                  key={category.id}
                  className="border border-line bg-beige-100 p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-green-900">
                        {category.name}
                      </span>
                      <span className="text-[9px] text-muted">
                        {count} product{count === 1 ? "" : "s"}
                      </span>
                      {!category.visible && <Badge tone="outline">Hidden</Badge>}
                    </span>

                    <form action={deleteCategoryAction}>
                      <input type="hidden" name="id" value={category.id} />
                      <button
                        type="submit"
                        disabled={count > 0}
                        title={
                          count > 0
                            ? "Move its products to another category first"
                            : "Delete category"
                        }
                        aria-label={`Delete ${category.name}`}
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger] disabled:cursor-not-allowed disabled:opacity-30"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                      </button>
                    </form>
                  </div>

                  <CategoryForm category={category} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="New category">
            <CategoryForm nextOrder={categories.length + 1} />
          </Panel>
        </div>

        {/* Collections */}
        <div className="flex flex-col gap-4">
          <Panel title="Collections" description={`${collections.length} total`}>
            <ul className="flex flex-col gap-2">
              {collections.map((collection) => (
                <li
                  key={collection.id}
                  className="border border-line bg-beige-100 p-3"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2">
                      <span className="text-[11px] font-medium text-green-900">
                        {collection.name}
                      </span>
                      {collection.featured && <Badge tone="gold">Featured</Badge>}
                      {!collection.visible && <Badge tone="outline">Hidden</Badge>}
                    </span>

                    <form action={deleteCollectionAction}>
                      <input type="hidden" name="id" value={collection.id} />
                      <button
                        type="submit"
                        aria-label={`Delete ${collection.name}`}
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                      </button>
                    </form>
                  </div>

                  <CollectionForm collection={collection} />
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="New collection">
            <CollectionForm nextOrder={collections.length + 1} />
          </Panel>
        </div>
      </AdminBody>
    </>
  );
}
