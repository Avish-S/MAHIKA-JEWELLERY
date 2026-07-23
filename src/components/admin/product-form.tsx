"use client";

import { saveProductAction, type ActionState } from "@/app/actions/admin";
import { Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Checkbox, Field, Input, Select, Textarea } from "@/components/ui/input";
import { ImageListInput } from "./image-list-input";
import { VariantsEditor } from "./variants-editor";
import type {
  Category,
  Collection,
  FilterGroup,
  FilterOption,
  Product,
  Warehouse,
} from "@/types";
import { AlertCircle } from "lucide-react";
import * as React from "react";

const initial: ActionState = {};

/**
 * Product editor.
 *
 * The attribute inputs are generated from the admin's own filter groups — add a
 * "Stone" group in Dynamic Filters and a Stone picker appears here with no code
 * change. That is the whole point of the dynamic filter system (Spec Doc 1A §9).
 */
export function ProductForm({
  product,
  categories,
  collections,
  warehouses,
  filterGroups,
  filterOptions,
  allProducts,
}: {
  product?: Product;
  categories: Category[];
  collections: Collection[];
  warehouses: Warehouse[];
  filterGroups: FilterGroup[];
  filterOptions: FilterOption[];
  allProducts: Product[];
}) {
  const [state, action, pending] = React.useActionState(saveProductAction, initial);
  const [images, setImages] = React.useState<string[]>(
    product?.images.map((i) => i.url) ?? [],
  );
  const [videos, setVideos] = React.useState<string[]>(product?.videos ?? []);

  const err = (field: string) => state.fieldErrors?.[field]?.[0];

  // Only groups backed by admin-managed options map onto product attributes;
  // category/collection/price are handled by dedicated fields.
  const attributeGroups = filterGroups.filter(
    (g) => g.source === "static" && g.type !== "range",
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      {product && <input type="hidden" name="id" value={product.id} />}

      {state.error && (
        <p
          role="alert"
          className="flex items-start gap-2 border border-[--color-danger]/30 bg-[--color-danger]/8 px-3 py-2.5 text-[11px] text-[--color-danger]"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1.5fr_1fr]">
        <div className="flex flex-col gap-4">
          <Panel title="Basics">
            <div className="flex flex-col gap-4">
              <Field label="Title" htmlFor="title" required error={err("title")}>
                <Input
                  id="title"
                  name="title"
                  defaultValue={product?.title}
                  required
                  invalid={Boolean(err("title"))}
                />
              </Field>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field
                  label="URL slug"
                  htmlFor="slug"
                  hint="Leave blank to generate from the title"
                  error={err("slug")}
                >
                  <Input
                    id="slug"
                    name="slug"
                    defaultValue={product?.slug}
                    invalid={Boolean(err("slug"))}
                  />
                </Field>

                <Field label="SKU" htmlFor="sku" required error={err("sku")}>
                  <Input
                    id="sku"
                    name="sku"
                    defaultValue={product?.sku}
                    required
                    invalid={Boolean(err("sku"))}
                  />
                </Field>
              </div>

              <Field
                label="Description"
                htmlFor="description"
                required
                error={err("description")}
              >
                <Textarea
                  id="description"
                  name="description"
                  defaultValue={product?.description}
                  required
                  className="min-h-32"
                  invalid={Boolean(err("description"))}
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Images" description="The first image is the primary shot.">
            <ImageListInput name="images" value={images} onChange={setImages} />
          </Panel>

          <Panel
            title="Videos"
            description="Optional. Paste video URLs (MP4 or Supabase Storage). Shown in the gallery."
          >
            <ImageListInput name="videos" value={videos} onChange={setVideos} />
          </Panel>

          <Panel title="Variants" description="For products sold in options (size, length).">
            <VariantsEditor initial={product?.variants ?? []} />
          </Panel>

          <Panel title="Pricing & tax">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field
                label="Price (₹)"
                htmlFor="price"
                required
                error={err("price")}
              >
                <Input
                  id="price"
                  name="price"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={product ? product.price / 100 : ""}
                  required
                  invalid={Boolean(err("price"))}
                />
              </Field>

              <Field
                label="MRP (₹)"
                htmlFor="mrp"
                hint="0 = no discount shown"
                error={err("mrp")}
              >
                <Input
                  id="mrp"
                  name="mrp"
                  type="number"
                  step="0.01"
                  min="0"
                  defaultValue={product ? product.mrp / 100 : 0}
                  invalid={Boolean(err("mrp"))}
                />
              </Field>

              <Field label="GST %" htmlFor="gstRate" error={err("gstRate")}>
                <Input
                  id="gstRate"
                  name="gstRate"
                  type="number"
                  step="0.01"
                  min="0"
                  max="28"
                  defaultValue={product?.gstRate ?? 3}
                />
              </Field>
            </div>
          </Panel>

          {attributeGroups.length > 0 && (
            <Panel
              title="Filter attributes"
              description="Generated from your Dynamic Filters — these drive the storefront sidebar."
            >
              <div className="flex flex-col gap-4">
                {attributeGroups.map((group) => {
                  const options = filterOptions
                    .filter((o) => o.groupId === group.id)
                    .sort((a, b) => a.order - b.order);
                  const selected = product?.attributes[group.slug] ?? [];

                  return (
                    <fieldset key={group.id}>
                      <legend className="mb-2 text-[10px] font-medium uppercase tracking-luxe text-green-900">
                        {group.name}
                      </legend>
                      <div className="flex flex-wrap gap-x-4 gap-y-2">
                        {options.length === 0 ? (
                          <p className="text-[10px] text-muted">
                            No options yet — add some under Dynamic Filters.
                          </p>
                        ) : (
                          options.map((option) => (
                            <label
                              key={option.id}
                              className="flex cursor-pointer items-center gap-1.5"
                            >
                              <Checkbox
                                name={`attr:${group.slug}`}
                                value={option.value}
                                defaultChecked={selected.includes(option.value)}
                              />
                              <span className="text-[11px] text-ink-soft">
                                {option.label}
                              </span>
                            </label>
                          ))
                        )}
                      </div>
                    </fieldset>
                  );
                })}
              </div>
            </Panel>
          )}
        </div>

        {/* Sidebar */}
        <div className="flex flex-col gap-4">
          <Panel title="Organisation">
            <div className="flex flex-col gap-4">
              <Field
                label="Category"
                htmlFor="categoryId"
                required
                error={err("categoryId")}
              >
                <Select
                  id="categoryId"
                  name="categoryId"
                  defaultValue={product?.categoryId ?? ""}
                  required
                >
                  <option value="" disabled>
                    Choose a category
                  </option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="Warehouse"
                htmlFor="warehouseId"
                required
                hint="Ships from this location"
                error={err("warehouseId")}
              >
                <Select
                  id="warehouseId"
                  name="warehouseId"
                  defaultValue={
                    product?.warehouseId ??
                    warehouses.find((w) => w.isDefault)?.id ??
                    warehouses[0]?.id ??
                    ""
                  }
                  required
                >
                  {warehouses.length === 0 && (
                    <option value="" disabled>
                      No warehouses — create one first
                    </option>
                  )}
                  {warehouses.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </Select>
              </Field>

              <fieldset>
                <legend className="mb-2 text-[10px] font-medium uppercase tracking-luxe text-green-900">
                  Collections
                </legend>
                <div className="flex flex-col gap-1.5">
                  {collections.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-1.5">
                      <Checkbox
                        name="collectionIds"
                        value={c.id}
                        defaultChecked={product?.collectionIds.includes(c.id)}
                      />
                      <span className="text-[11px] text-ink-soft">{c.name}</span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <Field
                label="Tags"
                htmlFor="tags"
                hint="Comma separated — used for related products"
              >
                <Input
                  id="tags"
                  name="tags"
                  defaultValue={product?.tags.join(", ")}
                />
              </Field>
            </div>
          </Panel>

          <Panel title="Inventory">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Stock" htmlFor="stock" required error={err("stock")}>
                <Input
                  id="stock"
                  name="stock"
                  type="number"
                  min="0"
                  defaultValue={product?.stock ?? 0}
                  required
                />
              </Field>

              <Field
                label="Low stock at"
                htmlFor="lowStockThreshold"
                hint="Alert threshold"
              >
                <Input
                  id="lowStockThreshold"
                  name="lowStockThreshold"
                  type="number"
                  min="0"
                  defaultValue={product?.lowStockThreshold ?? 5}
                />
              </Field>

              <Field label="Weight (g)" htmlFor="weightGrams">
                <Input
                  id="weightGrams"
                  name="weightGrams"
                  type="number"
                  step="0.1"
                  min="0"
                  defaultValue={product?.weightGrams ?? ""}
                />
              </Field>
            </div>

            <div className="mt-4 border-t border-line pt-4">
              <p className="mb-2 text-[10px] font-medium uppercase tracking-luxe text-green-900">
                Package dimensions (cm)
              </p>
              <p className="mb-3 text-[10px] text-muted">
                Used to calculate shipping rates.
              </p>
              <div className="grid grid-cols-3 gap-3">
                <Field label="Length" htmlFor="lengthCm">
                  <Input
                    id="lengthCm"
                    name="lengthCm"
                    type="number"
                    step="0.1"
                    min="0"
                    defaultValue={product?.dimensions?.lengthCm ?? ""}
                  />
                </Field>
                <Field label="Width" htmlFor="widthCm">
                  <Input
                    id="widthCm"
                    name="widthCm"
                    type="number"
                    step="0.1"
                    min="0"
                    defaultValue={product?.dimensions?.widthCm ?? ""}
                  />
                </Field>
                <Field label="Height" htmlFor="heightCm">
                  <Input
                    id="heightCm"
                    name="heightCm"
                    type="number"
                    step="0.1"
                    min="0"
                    defaultValue={product?.dimensions?.heightCm ?? ""}
                  />
                </Field>
              </div>
            </div>
          </Panel>

          <Panel title="Visibility">
            <div className="flex flex-col gap-3">
              <Field label="Status" htmlFor="status">
                <Select
                  id="status"
                  name="status"
                  defaultValue={product?.status ?? "draft"}
                >
                  <option value="draft">Draft — hidden from the storefront</option>
                  <option value="active">Active — live</option>
                  <option value="archived">Archived</option>
                </Select>
              </Field>

              {[
                { name: "featured", label: "Featured", checked: product?.featured },
                { name: "isNew", label: "Mark as New", checked: product?.isNew },
                {
                  name: "isBestSeller",
                  label: "Mark as Bestseller",
                  checked: product?.isBestSeller,
                },
              ].map((flag) => (
                <label key={flag.name} className="flex cursor-pointer items-center gap-2">
                  <Checkbox name={flag.name} defaultChecked={flag.checked} />
                  <span className="text-[11px] text-ink-soft">{flag.label}</span>
                </label>
              ))}
            </div>
          </Panel>

          <Panel title="Related products" description="Pinned recommendations">
            <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto">
              {allProducts
                .filter((p) => p.id !== product?.id)
                .map((p) => (
                  <label key={p.id} className="flex cursor-pointer items-center gap-1.5">
                    <Checkbox
                      name="relatedIds"
                      value={p.id}
                      defaultChecked={product?.relatedIds.includes(p.id)}
                    />
                    <span className="truncate text-[11px] text-ink-soft">
                      {p.title}
                    </span>
                  </label>
                ))}
            </div>
          </Panel>
        </div>
      </div>

      <div className="sticky bottom-0 flex items-center justify-end gap-2 border-t border-line bg-beige-100/95 px-4 py-3 backdrop-blur-sm">
        <Button type="submit" loading={pending} size="lg">
          {product ? "Save Changes" : "Create Product"}
        </Button>
      </div>
    </form>
  );
}
