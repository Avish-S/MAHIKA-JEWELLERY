import {
  adjustStockAction,
  archiveProductAction,
  deleteProductAction,
  duplicateProductAction,
  restoreProductAction,
} from "@/app/actions/admin";
import { AdminBody, AdminHeader, DataTable, Td, Th } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/primitives";
import { formatINR } from "@/lib/utils";
import { getCategories } from "@/services/catalog";
import { db } from "@/services/db";
import type { Product } from "@/types";
import { Copy, Pencil, Plus, Search } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export const metadata = { title: "Products" };

export default async function AdminProductsPage({
  searchParams,
}: PageProps<"/admin/products">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.toLowerCase() : "";
  const status = typeof params.status === "string" ? params.status : "all";

  const [all, categories] = await Promise.all([
    db.list<Product>("products"),
    getCategories(true),
  ]);

  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  const products = all
    .filter((p) => (status === "all" ? true : p.status === status))
    .filter(
      (p) =>
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q),
    )
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const counts = {
    all: all.length,
    active: all.filter((p) => p.status === "active").length,
    draft: all.filter((p) => p.status === "draft").length,
    archived: all.filter((p) => p.status === "archived").length,
  };

  return (
    <>
      <AdminHeader
        title="Products"
        description={`${counts.active} active · ${counts.draft} draft · ${counts.archived} archived`}
        actions={
          <Button asChild size="sm">
            <Link href="/admin/products/new">
              <Plus className="h-3.5 w-3.5" aria-hidden />
              New Product
            </Link>
          </Button>
        }
      />

      <AdminBody className="flex flex-col gap-4">
        {/* Filters */}
        <form className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              name="q"
              defaultValue={q}
              placeholder="Search title or SKU"
              aria-label="Search products"
              className="w-56 rounded-[2px] border border-line bg-beige-50 py-2 pl-7 pr-2 text-[11px] text-green-900 outline-none focus:border-green-700"
            />
          </div>

          <select
            name="status"
            defaultValue={status}
            aria-label="Filter by status"
            className="cursor-pointer rounded-[2px] border border-line bg-beige-50 px-2 py-2 text-[11px] text-green-900 outline-none focus:border-green-700"
          >
            <option value="all">All statuses ({counts.all})</option>
            <option value="active">Active ({counts.active})</option>
            <option value="draft">Draft ({counts.draft})</option>
            <option value="archived">Archived ({counts.archived})</option>
          </select>

          <Button type="submit" size="sm" variant="outline">
            Apply
          </Button>
          {(q || status !== "all") && (
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/products">Reset</Link>
            </Button>
          )}
        </form>

        <div className="border border-line bg-beige-50">
          <DataTable
            empty={products.length === 0}
            head={
              <>
                <Th>Product</Th>
                <Th>Category</Th>
                <Th className="text-right">Price</Th>
                <Th className="text-center">Stock</Th>
                <Th className="text-center">Status</Th>
                <Th className="text-right">Actions</Th>
              </>
            }
          >
            {products.map((product) => (
              <tr key={product.id} className="hover:bg-beige-100/60">
                <Td>
                  <div className="flex items-center gap-2.5">
                    <span className="relative h-9 w-9 shrink-0 overflow-hidden bg-beige-300">
                      {product.images[0] && (
                        <Image
                          src={product.images[0].url}
                          alt=""
                          fill
                          sizes="36px"
                          className="object-cover"
                        />
                      )}
                    </span>
                    <span className="min-w-0">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="block max-w-56 truncate text-[11px] text-green-900 transition-colors hover:text-green-600"
                      >
                        {product.title}
                      </Link>
                      <span className="block font-mono text-[9px] text-muted">
                        {product.sku}
                      </span>
                    </span>
                  </div>
                </Td>

                <Td className="text-[11px] text-ink-soft">
                  {categoryName.get(product.categoryId) ?? "—"}
                </Td>

                <Td className="text-right">
                  <span className="text-[11px] text-green-900">
                    {formatINR(product.price)}
                  </span>
                  {product.mrp > product.price && (
                    <span className="ml-1 text-[9px] text-muted line-through">
                      {formatINR(product.mrp)}
                    </span>
                  )}
                </Td>

                <Td className="text-center">
                  {/* Inline stock edit — the most common change by far. */}
                  <form action={adjustStockAction} className="inline-flex">
                    <input type="hidden" name="id" value={product.id} />
                    <input
                      name="stock"
                      type="number"
                      min={0}
                      defaultValue={product.stock}
                      aria-label={`Stock for ${product.title}`}
                      className={`w-14 rounded-[2px] border bg-beige-100 px-1.5 py-1 text-center text-[11px] outline-none focus:border-green-700 ${
                        product.stock <= 0
                          ? "border-[--color-danger]/40 text-[--color-danger]"
                          : product.stock <= product.lowStockThreshold
                            ? "border-[--color-warning]/40 text-[--color-warning]"
                            : "border-line text-green-900"
                      }`}
                    />
                  </form>
                </Td>

                <Td className="text-center">
                  <Badge
                    tone={
                      product.status === "active"
                        ? "green"
                        : product.status === "draft"
                          ? "neutral"
                          : "outline"
                    }
                  >
                    {product.status}
                  </Badge>
                </Td>

                <Td>
                  <div className="flex items-center justify-end gap-1">
                    <Link
                      href={`/admin/products/${product.id}`}
                      aria-label={`Edit ${product.title}`}
                      className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700"
                    >
                      <Pencil className="h-3 w-3" aria-hidden />
                    </Link>

                    <form action={duplicateProductAction}>
                      <input type="hidden" name="id" value={product.id} />
                      <button
                        type="submit"
                        aria-label={`Duplicate ${product.title}`}
                        title="Duplicate"
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700"
                      >
                        <Copy className="h-3 w-3" aria-hidden />
                      </button>
                    </form>

                    {product.status === "archived" ? (
                      <>
                        <form action={restoreProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <button
                            type="submit"
                            className="cursor-pointer rounded-[2px] border border-line px-2 py-1 text-[9px] uppercase tracking-luxe text-green-800 transition-colors hover:border-green-700"
                          >
                            Restore
                          </button>
                        </form>
                        <form action={deleteProductAction}>
                          <input type="hidden" name="id" value={product.id} />
                          <button
                            type="submit"
                            className="cursor-pointer rounded-[2px] border border-[--color-danger]/40 px-2 py-1 text-[9px] uppercase tracking-luxe text-[--color-danger] transition-colors hover:bg-[--color-danger]/10"
                          >
                            Delete
                          </button>
                        </form>
                      </>
                    ) : (
                      <form action={archiveProductAction}>
                        <input type="hidden" name="id" value={product.id} />
                        <button
                          type="submit"
                          className="cursor-pointer rounded-[2px] border border-line px-2 py-1 text-[9px] uppercase tracking-luxe text-muted transition-colors hover:border-[--color-warning] hover:text-[--color-warning]"
                        >
                          Archive
                        </button>
                      </form>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
          </DataTable>
        </div>

        <p className="text-[10px] text-muted">
          Products are archived rather than deleted so existing orders keep their
          history. Archived products can be deleted permanently.
        </p>
      </AdminBody>
    </>
  );
}
