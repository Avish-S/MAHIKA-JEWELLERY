import { AdminBody, AdminHeader } from "@/components/admin/shell";
import { ProductForm } from "@/components/admin/product-form";
import { Button } from "@/components/ui/button";
import { getCategories, getCollections } from "@/services/catalog";
import { getWarehouses } from "@/services/warehouses";
import { db } from "@/services/db";
import type { FilterGroup, FilterOption, Product } from "@/types";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata = { title: "Edit Product" };

export default async function EditProductPage({
  params,
}: PageProps<"/admin/products/[id]">) {
  const { id } = await params;
  const isNew = id === "new";

  const [product, categories, collections, warehouses, filterGroups, filterOptions, allProducts] =
    await Promise.all([
      isNew ? Promise.resolve(null) : db.get<Product>("products", id),
      getCategories(true),
      getCollections(true),
      getWarehouses(),
      db.list<FilterGroup>("filter_groups"),
      db.list<FilterOption>("filter_options"),
      db.list<Product>("products"),
    ]);

  if (!isNew && !product) notFound();

  return (
    <>
      <AdminHeader
        title={isNew ? "New Product" : (product?.title ?? "Edit Product")}
        description={isNew ? "Add a piece to the catalogue." : `SKU ${product?.sku}`}
        actions={
          <>
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/products">Back</Link>
            </Button>
            {product && product.status === "active" && (
              <Button asChild size="sm" variant="outline">
                <Link href={`/product/${product.slug}`} target="_blank">
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                  View
                </Link>
              </Button>
            )}
          </>
        }
      />

      <AdminBody>
        <ProductForm
          product={product ?? undefined}
          categories={categories}
          collections={collections}
          warehouses={warehouses}
          filterGroups={filterGroups.sort((a, b) => a.order - b.order)}
          filterOptions={filterOptions}
          allProducts={allProducts}
        />
      </AdminBody>
    </>
  );
}
