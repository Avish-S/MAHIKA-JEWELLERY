"use server";

import { isAdminEmail } from "@/lib/config";
import { getCurrentUser, isAdmin } from "@/services/auth";
import { auditCreate, auditUpdate, db, newId } from "@/services/db";
import { logStockChange } from "@/services/inventory";
import { sendOrderStatusEmail } from "@/services/notify";
import { slugify } from "@/lib/utils";
import type {
  Category,
  Collection,
  Coupon,
  FilterGroup,
  FilterOption,
  HomepageSection,
  Navigation,
  Order,
  OrderStatus,
  Product,
  Review,
  Settings,
  Warehouse,
} from "@/types";
import { revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { STOREFRONT_TAG } from "@/services/cache-tags";

/**
 * Admin mutations (Spec Doc 1B).
 *
 * Every action re-checks the caller's role here rather than trusting the layout
 * — a Server Action is a public HTTP endpoint, and the fact that the UI is
 * behind a guarded layout does not stop anyone from POSTing straight to it.
 */

async function requireStaff() {
  // isAdmin() verifies the session AND the email-based entitlement for the admin
  // role (staff is a separate, email-independent role).
  if (!(await isAdmin())) throw new Error("Not authorised.");
  return (await getCurrentUser())!;
}

/** Admin-only (not staff) — destructive or financial changes. */
async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== "admin" || !isAdminEmail(user.email)) {
    throw new Error("Not authorised.");
  }
  return user;
}

/** Writes an audit trail entry (Spec Doc 3A §Security: audit logs). */
async function audit(
  userId: string,
  action: string,
  target: string,
  detail?: string,
) {
  await db.set("audit_logs", {
    id: newId("log"),
    userId,
    action,
    target,
    detail: detail ?? null,
    at: new Date().toISOString(),
  } as never);
}

function revalidateStorefront() {
  // Purge the cached storefront data reads (see services/cache-tags.ts) so an
  // edit shows on the next visit, then refresh the rendered pages themselves.
  // `{ expire: 0 }` forces the tagged entries to refetch immediately (verified
  // against Next 16's cache — a plain single-arg call is no longer valid here).
  revalidateTag(STOREFRONT_TAG, { expire: 0 });
  revalidatePath("/", "layout");
}

export interface ActionState {
  ok?: boolean;
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

/* ============================================================== Products === */

const productSchema = z.object({
  title: z.string().min(2, { error: "Give the product a title." }).trim(),
  slug: z.string().trim().optional(),
  description: z.string().min(10, { error: "Describe the product." }),
  sku: z.string().min(1, { error: "SKU is required." }).trim(),
  categoryId: z.string().min(1, { error: "Choose a category." }),
  warehouseId: z.string().min(1, { error: "Choose a warehouse." }),
  price: z.coerce.number().min(1, { error: "Price must be above zero." }),
  mrp: z.coerce.number().min(0),
  gstRate: z.coerce.number().min(0).max(28),
  stock: z.coerce.number().int().min(0),
  lowStockThreshold: z.coerce.number().int().min(0),
  weightGrams: z.coerce.number().min(0).optional(),
  lengthCm: z.coerce.number().min(0).optional(),
  widthCm: z.coerce.number().min(0).optional(),
  heightCm: z.coerce.number().min(0).optional(),
  status: z.enum(["active", "draft", "archived"]),
  featured: z.coerce.boolean(),
  isNew: z.coerce.boolean(),
  isBestSeller: z.coerce.boolean(),
});

export async function saveProductAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();

  const id = String(formData.get("id") ?? "");
  const raw = Object.fromEntries(formData);

  const parsed = productSchema.safeParse({
    ...raw,
    featured: formData.get("featured") === "on",
    isNew: formData.get("isNew") === "on",
    isBestSeller: formData.get("isBestSeller") === "on",
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const data = parsed.data;

  // Prices are entered in rupees but stored in paise everywhere else.
  const price = Math.round(data.price * 100);
  const mrp = Math.round(data.mrp * 100);

  if (mrp > 0 && mrp < price) {
    return { fieldErrors: { mrp: ["MRP cannot be lower than the selling price."] } };
  }

  const images = formData
    .getAll("images")
    .map((v) => String(v).trim())
    .filter(Boolean)
    .map((url, order) => ({ url, alt: `${data.title} — view ${order + 1}`, order }));

  const collectionIds = formData.getAll("collectionIds").map(String).filter(Boolean);
  const relatedIds = formData.getAll("relatedIds").map(String).filter(Boolean);
  const tags = String(formData.get("tags") ?? "")
    .split(",")
    .map((t) => slugify(t))
    .filter(Boolean);

  // Dynamic attributes arrive as attr:<groupSlug> so a new admin-created filter
  // group needs no change here.
  const attributes: Record<string, string[]> = {};
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("attr:")) continue;
    const slug = key.slice(5);
    const v = String(value);
    if (!v) continue;
    attributes[slug] = [...(attributes[slug] ?? []), v];
  }

  // Videos — URL list, same shape as images.
  const videos = formData
    .getAll("videos")
    .map((v) => String(v).trim())
    .filter(Boolean);

  // Variants — a JSON array from the editor, already in paise. Parse defensively
  // so a malformed payload degrades to "no variants" rather than a 500.
  let variants: Product["variants"] = [];
  try {
    const raw = JSON.parse(String(formData.get("variants") ?? "[]"));
    if (Array.isArray(raw)) {
      variants = raw
        .filter(
          (v) => v && typeof v.name === "string" && typeof v.value === "string",
        )
        .map((v, i) => ({
          id: String(v.id ?? `var_${i}`),
          name: String(v.name).trim(),
          value: String(v.value).trim(),
          sku: String(v.sku ?? "").trim(),
          priceDelta: Math.round(Number(v.priceDelta) || 0),
          stock: Math.max(0, Math.floor(Number(v.stock) || 0)),
        }));
    }
  } catch {
    variants = [];
  }

  // Split the flat cm fields out of `data` into a dimensions object.
  const { lengthCm, widthCm, heightCm, ...productData } = data;
  const dimensions =
    lengthCm || widthCm || heightCm
      ? { lengthCm: lengthCm ?? 0, widthCm: widthCm ?? 0, heightCm: heightCm ?? 0 }
      : undefined;

  const slug = productData.slug ? slugify(productData.slug) : slugify(productData.title);

  // Slugs are the product's public URL — a duplicate would shadow another page.
  const all = await db.list<Product>("products");
  if (all.some((p) => p.slug === slug && p.id !== id)) {
    return { fieldErrors: { slug: ["Another product already uses that slug."] } };
  }

  if (id) {
    const existing = await db.get<Product>("products", id);
    if (!existing) return { error: "Product no longer exists." };

    await db.update<Product>("products", id, {
      ...productData,
      slug,
      price,
      mrp,
      images: images.length ? images : existing.images,
      videos,
      collectionIds,
      relatedIds,
      tags,
      attributes,
      variants,
      dimensions,
      ...auditUpdate(),
    });

    // Log a manual stock change made through the editor.
    if (existing.stock !== productData.stock) {
      await logStockChange({
        product: existing,
        previousStock: existing.stock,
        newStock: productData.stock,
        reason: "product_edit",
        userId: user.id,
        userName: user.name,
      });
    }

    await audit(user.id, "product.update", id, productData.title);
  } else {
    const product: Product = {
      id: newId("prd"),
      ...productData,
      slug,
      price,
      mrp,
      images,
      videos,
      collectionIds,
      relatedIds,
      tags,
      attributes,
      variants,
      dimensions,
      ratingAvg: 0,
      ratingCount: 0,
      seo: {
        title: `${productData.title} — Mahika Jewellery`,
        description: productData.description.slice(0, 155),
      },
      ...auditCreate(user.id),
    };

    await db.set("products", product);
    await audit(user.id, "product.create", product.id, productData.title);

    // Initial stock is a movement worth recording.
    if (product.stock > 0) {
      await logStockChange({
        product,
        previousStock: 0,
        newStock: product.stock,
        reason: "restock",
        note: "Initial stock",
        userId: user.id,
        userName: user.name,
      });
    }
  }

  revalidateStorefront();
  redirect("/admin/products");
}

/** Archive rather than delete (Spec Doc 1B §Inventory). */
export async function archiveProductAction(formData: FormData) {
  const user = await requireStaff();
  const id = String(formData.get("id"));

  await db.update<Product>("products", id, {
    status: "archived",
    ...auditUpdate(),
  });
  await audit(user.id, "product.archive", id);

  revalidateStorefront();
  revalidatePath("/admin/products");
}

export async function restoreProductAction(formData: FormData) {
  const user = await requireStaff();
  const id = String(formData.get("id"));

  await db.update<Product>("products", id, {
    status: "active",
    ...auditUpdate(),
  });
  await audit(user.id, "product.restore", id);

  revalidateStorefront();
  revalidatePath("/admin/products");
}

/**
 * Duplicate a product. The copy starts as a draft with a unique SKU/slug, so it
 * never collides with the original or goes live before the owner is ready.
 */
export async function duplicateProductAction(formData: FormData) {
  const user = await requireStaff();
  const id = String(formData.get("id"));

  const source = await db.get<Product>("products", id);
  if (!source) return;

  const all = await db.list<Product>("products");
  const uniqueSlug = (base: string) => {
    let slug = `${base}-copy`;
    let i = 2;
    while (all.some((p) => p.slug === slug)) slug = `${base}-copy-${i++}`;
    return slug;
  };
  const uniqueSku = (base: string) => {
    let sku = `${base}-COPY`;
    let i = 2;
    while (all.some((p) => p.sku === sku)) sku = `${base}-COPY-${i++}`;
    return sku;
  };

  const copy: Product = {
    ...source,
    id: newId("prd"),
    title: `${source.title} (Copy)`,
    slug: uniqueSlug(source.slug),
    sku: uniqueSku(source.sku),
    status: "draft",
    featured: false,
    // Reviews belong to the original; the copy starts fresh.
    ratingAvg: 0,
    ratingCount: 0,
    ...auditCreate(user.id),
  };

  await db.set("products", copy);
  await audit(user.id, "product.duplicate", copy.id, `from ${source.title}`);

  revalidatePath("/admin/products");
  redirect(`/admin/products/${copy.id}`);
}

/** Hard delete — admin only, and only for archived products. */
export async function deleteProductAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("id"));

  const product = await db.get<Product>("products", id);
  if (!product) return;

  // Deleting a live product would break any order that references it.
  if (product.status !== "archived") {
    throw new Error("Archive the product before deleting it.");
  }

  await db.remove("products", id);
  await audit(user.id, "product.delete", id, product.title);

  revalidateStorefront();
  revalidatePath("/admin/products");
}

/** Quick stock adjustment from the products table. */
export async function adjustStockAction(formData: FormData) {
  const user = await requireStaff();
  const id = String(formData.get("id"));
  const stock = Number(formData.get("stock"));

  if (!Number.isFinite(stock) || stock < 0) return;

  const existing = await db.get<Product>("products", id);
  if (!existing) return;

  await db.update<Product>("products", id, { stock, ...auditUpdate() });
  await audit(user.id, "product.stock", id, `set to ${stock}`);

  // Record the movement in the inventory log.
  await logStockChange({
    product: existing,
    previousStock: existing.stock,
    newStock: stock,
    reason: stock > existing.stock ? "restock" : "manual",
    userId: user.id,
    userName: user.name,
  });

  revalidateStorefront();
  revalidatePath("/admin/products");
  revalidatePath("/admin/inventory");
}

/* ============================================================ Categories === */

export async function saveCategoryAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { fieldErrors: { name: ["Enter a category name."] } };

  const slug = slugify(String(formData.get("slug") || name));
  const payload = {
    name,
    slug,
    description: String(formData.get("description") ?? ""),
    icon: String(formData.get("icon") ?? "") || undefined,
    image: String(formData.get("image") ?? "") || undefined,
    order: Number(formData.get("order") ?? 0),
    visible: formData.get("visible") === "on",
  };

  const all = await db.list<Category>("categories");
  if (all.some((c) => c.slug === slug && c.id !== id)) {
    return { fieldErrors: { slug: ["Another category already uses that slug."] } };
  }

  if (id) {
    await db.update<Category>("categories", id, { ...payload, ...auditUpdate() });
    await audit(user.id, "category.update", id, name);
  } else {
    const category: Category = {
      id: newId("cat"),
      parentId: null,
      ...payload,
      ...auditCreate(user.id),
    };
    await db.set("categories", category);
    await audit(user.id, "category.create", category.id, name);
  }

  revalidateStorefront();
  return { ok: true };
}

export async function deleteCategoryAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("id"));

  // Orphaning products would leave them unreachable and unfilterable.
  const products = await db.list<Product>("products");
  const inUse = products.filter((p) => p.categoryId === id).length;
  if (inUse > 0) {
    throw new Error(
      `${inUse} product${inUse === 1 ? "" : "s"} still use this category. Move them first.`,
    );
  }

  await db.remove("categories", id);
  await audit(user.id, "category.delete", id);

  revalidateStorefront();
  revalidatePath("/admin/categories");
}

/* =========================================================== Collections === */

export async function saveCollectionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { fieldErrors: { name: ["Enter a collection name."] } };

  const slug = slugify(String(formData.get("slug") || name));
  const payload = {
    name,
    slug,
    description: String(formData.get("description") ?? ""),
    image: String(formData.get("image") ?? "") || undefined,
    order: Number(formData.get("order") ?? 0),
    visible: formData.get("visible") === "on",
    featured: formData.get("featured") === "on",
  };

  if (id) {
    await db.update<Collection>("collections", id, { ...payload, ...auditUpdate() });
    await audit(user.id, "collection.update", id, name);
  } else {
    const collection: Collection = {
      id: newId("col"),
      ...payload,
      ...auditCreate(user.id),
    };
    await db.set("collections", collection);
    await audit(user.id, "collection.create", collection.id, name);
  }

  revalidateStorefront();
  return { ok: true };
}

export async function deleteCollectionAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("id"));

  // Unlike categories, a product can lose a collection without being orphaned —
  // so clean the references up rather than blocking the delete.
  const products = await db.list<Product>("products");
  for (const product of products) {
    if (product.collectionIds.includes(id)) {
      await db.update<Product>("products", product.id, {
        collectionIds: product.collectionIds.filter((c) => c !== id),
        ...auditUpdate(),
      });
    }
  }

  await db.remove("collections", id);
  await audit(user.id, "collection.delete", id);

  revalidateStorefront();
  revalidatePath("/admin/categories");
}

/* =============================================================== Filters === */

export async function saveFilterGroupAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { fieldErrors: { name: ["Enter a filter name."] } };

  const slug = slugify(String(formData.get("slug") || name));

  const groups = await db.list<FilterGroup>("filter_groups");
  if (groups.some((g) => g.slug === slug && g.id !== id)) {
    return { fieldErrors: { slug: ["Another filter group uses that key."] } };
  }

  const type = String(formData.get("type")) as FilterGroup["type"];
  const source = String(formData.get("source")) as FilterGroup["source"];

  const payload = {
    name,
    slug,
    type,
    source,
    order: Number(formData.get("order") ?? 0),
    visible: formData.get("visible") === "on",
    collapsed: formData.get("collapsed") === "on",
    categoryIds: formData.getAll("categoryIds").map(String).filter(Boolean),
    ...(type === "range"
      ? {
          range: {
            min: Math.round(Number(formData.get("rangeMin") ?? 0) * 100),
            max: Math.round(Number(formData.get("rangeMax") ?? 0) * 100),
            step: Math.round(Number(formData.get("rangeStep") ?? 1) * 100),
          },
        }
      : {}),
  };

  if (id) {
    await db.update<FilterGroup>("filter_groups", id, {
      ...payload,
      ...auditUpdate(),
    });
    await audit(user.id, "filter.update", id, name);
  } else {
    const group: FilterGroup = {
      id: newId("fg"),
      ...payload,
      ...auditCreate(user.id),
    };
    await db.set("filter_groups", group);
    await audit(user.id, "filter.create", group.id, name);
  }

  revalidateStorefront();
  return { ok: true };
}

export async function deleteFilterGroupAction(formData: FormData) {
  const user = await requireStaff();
  const id = String(formData.get("id"));

  // Options are meaningless without their group.
  const options = await db.list<FilterOption>("filter_options");
  for (const option of options.filter((o) => o.groupId === id)) {
    await db.remove("filter_options", option.id);
  }

  await db.remove("filter_groups", id);
  await audit(user.id, "filter.delete", id);

  revalidateStorefront();
  revalidatePath("/admin/filters");
}

export async function saveFilterOptionAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();

  const id = String(formData.get("id") ?? "");
  const groupId = String(formData.get("groupId"));
  const label = String(formData.get("label") ?? "").trim();

  if (!label) return { fieldErrors: { label: ["Enter an option label."] } };

  const payload = {
    groupId,
    label,
    value: slugify(String(formData.get("value") || label)),
    order: Number(formData.get("order") ?? 0),
    visible: formData.get("visible") === "on",
    colorHex: String(formData.get("colorHex") ?? "") || undefined,
  };

  if (id) {
    await db.update<FilterOption>("filter_options", id, {
      ...payload,
      ...auditUpdate(),
    });
  } else {
    await db.set("filter_options", {
      id: newId("fo"),
      ...payload,
      ...auditCreate(user.id),
    });
  }

  revalidateStorefront();
  return { ok: true };
}

export async function deleteFilterOptionAction(formData: FormData) {
  await requireStaff();
  await db.remove("filter_options", String(formData.get("id")));
  revalidateStorefront();
  revalidatePath("/admin/filters");
}

/* ====================================================== Homepage builder === */

export async function reorderSectionsAction(formData: FormData) {
  await requireStaff();

  const ids = String(formData.get("order") ?? "").split(",").filter(Boolean);

  await Promise.all(
    ids.map((id, index) =>
      db.update<HomepageSection>("homepage_sections", id, {
        order: index + 1,
        ...auditUpdate(),
      }),
    ),
  );

  revalidateStorefront();
  revalidatePath("/admin/homepage");
}

export async function toggleSectionAction(formData: FormData) {
  await requireStaff();

  const id = String(formData.get("id"));
  const section = await db.get<HomepageSection>("homepage_sections", id);
  if (!section) return;

  await db.update<HomepageSection>("homepage_sections", id, {
    visible: !section.visible,
    ...auditUpdate(),
  });

  revalidateStorefront();
  revalidatePath("/admin/homepage");
}

export async function renameSectionAction(formData: FormData) {
  await requireStaff();

  await db.update<HomepageSection>(
    "homepage_sections",
    String(formData.get("id")),
    { name: String(formData.get("name")), ...auditUpdate() },
  );

  revalidateStorefront();
  revalidatePath("/admin/homepage");
}

export async function deleteSectionAction(formData: FormData) {
  await requireStaff();
  await db.remove("homepage_sections", String(formData.get("id")));
  revalidateStorefront();
  revalidatePath("/admin/homepage");
}

export async function addSectionAction(formData: FormData) {
  const user = await requireStaff();

  const type = String(formData.get("type")) as HomepageSection["type"];
  const sections = await db.list<HomepageSection>("homepage_sections");

  const defaults: Record<string, Record<string, unknown>> = {
    hero: { autoplayMs: 6000, slides: [] },
    trust_badges: { badges: [] },
    feature_strip: { features: [] },
    category_rail: { showAll: true, categoryIds: [] },
    product_grid: { source: "all", perPage: 12, showFilters: true },
    promo_tiles: { tiles: [] },
    testimonials: { title: "What Our Customers Say", items: [] },
    newsletter: {
      title: "Join Our List",
      body: "",
      ctaLabel: "Subscribe",
      placeholder: "Enter your email",
    },
    rich_text: { title: "", body: "" },
  };

  const section: HomepageSection = {
    id: newId("sec"),
    type,
    name: String(formData.get("name") || type.replace(/_/g, " ")),
    order: sections.length + 1,
    visible: false, // new sections start hidden so nothing half-built goes live
    config: defaults[type] ?? {},
    ...auditCreate(user.id),
  };

  await db.set("homepage_sections", section);
  revalidateStorefront();
  redirect(`/admin/homepage/${section.id}`);
}

/** Persists a section's JSON config from the section editor. */
export async function saveSectionConfigAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();

  const id = String(formData.get("id"));
  const raw = String(formData.get("config") ?? "{}");

  let config: Record<string, unknown>;
  try {
    config = JSON.parse(raw);
  } catch {
    return { error: "That isn't valid JSON — check for a trailing comma." };
  }

  await db.update<HomepageSection>("homepage_sections", id, {
    name: String(formData.get("name") ?? ""),
    visible: formData.get("visible") === "on",
    config,
    ...auditUpdate(),
  });

  revalidateStorefront();
  return { ok: true };
}

/* ============================================================ Navigation === */

export async function saveNavigationAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();

  let items: Navigation["items"];
  try {
    items = JSON.parse(String(formData.get("items") ?? "[]"));
  } catch {
    return { error: "That isn't valid JSON — check for a trailing comma." };
  }

  await db.update<Navigation>("navigation", "main", { items, ...auditUpdate() });
  revalidateStorefront();
  return { ok: true };
}

/* ============================================================== Settings === */

export async function saveSettingsAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireAdmin();

  const current = await db.get<Settings>("settings", "global");
  if (!current) return { error: "Settings document is missing." };

  const num = (key: string, fallback: number) => {
    const value = Number(formData.get(key));
    return Number.isFinite(value) ? value : fallback;
  };

  const patch: Partial<Settings> = {
    brand: {
      ...current.brand,
      name: String(formData.get("brandName") ?? current.brand.name),
      tagline: String(formData.get("tagline") ?? current.brand.tagline),
      logo: String(formData.get("logo") ?? "") || undefined,
      favicon: String(formData.get("favicon") ?? "") || undefined,
      footerBlurb: String(formData.get("footerBlurb") ?? current.brand.footerBlurb),
    },
    contact: {
      ...current.contact,
      email: String(formData.get("email") ?? current.contact.email),
      phone: String(formData.get("phone") ?? current.contact.phone),
      address: String(formData.get("address") ?? current.contact.address),
      instagram: String(formData.get("instagram") ?? "") || undefined,
      facebook: String(formData.get("facebook") ?? "") || undefined,
      pinterest: String(formData.get("pinterest") ?? "") || undefined,
      youtube: String(formData.get("youtube") ?? "") || undefined,
      whatsapp: String(formData.get("whatsapp") ?? "") || undefined,
    },
    tax: {
      ...current.tax,
      defaultGstRate: num("defaultGstRate", current.tax.defaultGstRate),
      pricesIncludeGst: formData.get("pricesIncludeGst") === "on",
      gstin: String(formData.get("gstin") ?? "") || undefined,
    },
    shipping: {
      ...current.shipping,
      // Money fields are entered in rupees.
      freeShippingThreshold: Math.round(
        num("freeShippingThreshold", current.shipping.freeShippingThreshold / 100) * 100,
      ),
      flatRate: Math.round(num("flatRate", current.shipping.flatRate / 100) * 100),
      handlingFee: Math.round(num("handlingFee", current.shipping.handlingFee / 100) * 100),
      pickupPincode: String(formData.get("pickupPincode") ?? current.shipping.pickupPincode),
      estimatedDaysMin: num("estimatedDaysMin", current.shipping.estimatedDaysMin),
      estimatedDaysMax: num("estimatedDaysMax", current.shipping.estimatedDaysMax),
    },
    returns: {
      windowDays: num("returnWindowDays", current.returns.windowDays),
      policy: String(formData.get("returnPolicy") ?? current.returns.policy),
    },
    announcement: {
      enabled: formData.get("announcementEnabled") === "on",
      greeting: String(formData.get("greeting") ?? ""),
      messages: formData
        .getAll("announcementMessages")
        .map(String)
        .map((m) => m.trim())
        .filter(Boolean),
    },
    popup: {
      enabled: formData.get("popupEnabled") === "on",
      title: String(formData.get("popupTitle") ?? current.popup.title),
      body: String(formData.get("popupBody") ?? current.popup.body),
      ctaLabel: String(formData.get("popupCtaLabel") ?? current.popup.ctaLabel),
      ctaHref: String(formData.get("popupCtaHref") ?? current.popup.ctaHref),
      image: String(formData.get("popupImage") ?? "") || undefined,
      delayMs: num("popupDelayMs", current.popup.delayMs),
      dismissDays: num("popupDismissDays", current.popup.dismissDays),
    },
    seo: {
      title: String(formData.get("seoTitle") ?? ""),
      description: String(formData.get("seoDescription") ?? ""),
      keywords: String(formData.get("seoKeywords") ?? "")
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
    },
    paymentsEnabled: formData.get("paymentsEnabled") === "on",
    ...auditUpdate(),
  };

  if (patch.shipping!.estimatedDaysMin > patch.shipping!.estimatedDaysMax) {
    return {
      fieldErrors: {
        estimatedDaysMin: ["Minimum delivery days cannot exceed the maximum."],
      },
    };
  }

  await db.update<Settings>("settings", "global", patch);
  await audit(user.id, "settings.update", "global");

  revalidateStorefront();
  return { ok: true };
}

/** Footer columns are edited as JSON — the shape is a nested list. */
export async function saveFooterAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireStaff();

  let footerColumns: Settings["footerColumns"];
  try {
    footerColumns = JSON.parse(String(formData.get("footerColumns") ?? "[]"));
  } catch {
    return { error: "That isn't valid JSON — check for a trailing comma." };
  }

  await db.update<Settings>("settings", "global", {
    footerColumns,
    ...auditUpdate(),
  });

  revalidateStorefront();
  return { ok: true };
}

/* =============================================================== Coupons === */

export async function saveCouponAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();

  const id = String(formData.get("id") ?? "");
  const code = String(formData.get("code") ?? "").trim().toUpperCase();

  if (code.length < 3) {
    return { fieldErrors: { code: ["Use at least 3 characters."] } };
  }

  const coupons = await db.list<Coupon>("coupons");
  if (coupons.some((c) => c.code === code && c.id !== id)) {
    return { fieldErrors: { code: ["That code already exists."] } };
  }

  const type = String(formData.get("type")) as Coupon["type"];
  const value = Number(formData.get("value"));

  if (type === "percent" && (value <= 0 || value > 100)) {
    return { fieldErrors: { value: ["A percentage must be between 1 and 100."] } };
  }
  if (type === "flat" && value <= 0) {
    return { fieldErrors: { value: ["Enter a discount amount."] } };
  }

  const payload = {
    code,
    description: String(formData.get("description") ?? ""),
    type,
    // Percent stays a percentage; flat amounts are rupees → paise.
    value: type === "percent" ? value : Math.round(value * 100),
    maxDiscount: Math.round(Number(formData.get("maxDiscount") ?? 0) * 100),
    minOrderValue: Math.round(Number(formData.get("minOrderValue") ?? 0) * 100),
    categoryIds: formData.getAll("categoryIds").map(String).filter(Boolean),
    usageLimit: Number(formData.get("usageLimit") ?? 0),
    perUserLimit: Number(formData.get("perUserLimit") ?? 0),
    startsAt: new Date(String(formData.get("startsAt"))).toISOString(),
    expiresAt: new Date(String(formData.get("expiresAt"))).toISOString(),
    active: formData.get("active") === "on",
  };

  if (new Date(payload.startsAt) >= new Date(payload.expiresAt)) {
    return { fieldErrors: { expiresAt: ["The expiry must be after the start date."] } };
  }

  if (id) {
    await db.update<Coupon>("coupons", id, { ...payload, ...auditUpdate() });
    await audit(user.id, "coupon.update", id, code);
  } else {
    await db.set("coupons", {
      id: newId("cpn"),
      ...payload,
      usedCount: 0,
      ...auditCreate(user.id),
    });
    await audit(user.id, "coupon.create", code);
  }

  revalidateStorefront();
  return { ok: true };
}

export async function deleteCouponAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("id"));
  await db.remove("coupons", id);
  await audit(user.id, "coupon.delete", id);
  revalidatePath("/admin/coupons");
}

/* ================================================================ Orders === */

export async function updateOrderStatusAction(formData: FormData) {
  const user = await requireStaff();

  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as OrderStatus;
  const note = String(formData.get("note") ?? "");

  const order = await db.get<Order>("orders", id);
  if (!order) return;

  const updated = await db.update<Order>("orders", id, {
    status,
    timeline: [
      ...order.timeline,
      { status, at: new Date().toISOString(), note: note || undefined },
    ],
    ...auditUpdate(),
  });

  // Notify the customer of the new status: an in-app notification always, plus
  // an email when a provider is configured. Both best-effort — a mail failure
  // must not fail the status update the owner just made.
  const notifyStatuses: OrderStatus[] = [
    "packed",
    "shipped",
    "out_for_delivery",
    "delivered",
  ];
  if (notifyStatuses.includes(status)) {
    await db
      .set("notifications", {
        id: newId("ntf"),
        userId: order.userId,
        type: "shipping" as const,
        title: `Order ${order.orderNumber} — ${status.replace(/_/g, " ")}`,
        body: `Your order status is now ${status.replace(/_/g, " ")}.`,
        href: `/order/${order.id}`,
        read: false,
        ...auditCreate(order.userId),
      } as never)
      .catch(() => {});

    await sendOrderStatusEmail(updated).catch(() => {});
  }

  await audit(user.id, "order.status", id, status);
  revalidatePath(`/admin/orders/${id}`);
  revalidatePath("/admin/orders");
}

export async function addOrderNoteAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id"));

  await db.update<Order>("orders", id, {
    notes: String(formData.get("notes") ?? ""),
    ...auditUpdate(),
  });

  revalidatePath(`/admin/orders/${id}`);
}

/* =============================================================== Inbox ===== */

/** Contact enquiries and newsletter signups both land in `notifications`. */
export async function markNotificationReadAction(formData: FormData) {
  await requireStaff();
  const id = String(formData.get("id"));
  const read = String(formData.get("read")) === "1";

  await db.update("notifications", id, { read } as never);
  revalidatePath("/admin/inbox");
}

export async function deleteNotificationAction(formData: FormData) {
  await requireStaff();
  await db.remove("notifications", String(formData.get("id")));
  revalidatePath("/admin/inbox");
}

/* =============================================================== Reviews === */

export async function moderateReviewAction(formData: FormData) {
  const user = await requireStaff();

  const id = String(formData.get("id"));
  const approve = String(formData.get("approve")) === "1";

  const review = await db.get<Review>("reviews", id);
  if (!review) return;

  if (!approve) {
    await db.remove("reviews", id);
    await audit(user.id, "review.reject", id);
  } else {
    await db.update<Review>("reviews", id, { approved: true, ...auditUpdate() });
    await audit(user.id, "review.approve", id);

    // Approving a review changes the product's aggregate rating, so recompute
    // it from the approved set rather than nudging a counter.
    const all = await db.list<Review>("reviews");
    const approved = all.filter(
      (r) => r.productId === review.productId && r.approved,
    );
    const ratingAvg =
      approved.reduce((sum, r) => sum + r.rating, 0) / (approved.length || 1);

    await db.update<Product>("products", review.productId, {
      ratingAvg: Math.round(ratingAvg * 10) / 10,
      ratingCount: approved.length,
      ...auditUpdate(),
    });
  }

  revalidateStorefront();
  revalidatePath("/admin/reviews");
}

/* ============================================================ Warehouses === */

export async function saveWarehouseAction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireStaff();

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  if (name.length < 2) return { fieldErrors: { name: ["Enter a warehouse name."] } };

  const payload = {
    name,
    code: String(formData.get("code") ?? "").trim().toUpperCase(),
    pickupNickname: String(formData.get("pickupNickname") ?? "").trim(),
    contactName: String(formData.get("contactName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    email: String(formData.get("email") ?? ""),
    address: {
      line1: String(formData.get("line1") ?? ""),
      line2: String(formData.get("line2") ?? "") || undefined,
      city: String(formData.get("city") ?? ""),
      state: String(formData.get("state") ?? ""),
      pincode: String(formData.get("pincode") ?? ""),
    },
    isDefault: formData.get("isDefault") === "on",
    active: formData.get("active") === "on",
  };

  // Only one warehouse can be the default — clear the flag on the others.
  if (payload.isDefault) {
    const all = await db.list<Warehouse>("warehouses");
    for (const w of all) {
      if (w.id !== id && w.isDefault) {
        await db.update<Warehouse>("warehouses", w.id, { isDefault: false });
      }
    }
  }

  if (id) {
    await db.update<Warehouse>("warehouses", id, { ...payload, ...auditUpdate() });
    await audit(user.id, "warehouse.update", id, name);
  } else {
    await db.set("warehouses", {
      id: newId("wh"),
      ...payload,
      ...auditCreate(user.id),
    });
    await audit(user.id, "warehouse.create", name);
  }

  revalidatePath("/admin/warehouses");
  revalidateStorefront();
  return { ok: true };
}

export async function deleteWarehouseAction(formData: FormData) {
  const user = await requireAdmin();
  const id = String(formData.get("id"));

  // Refuse to orphan products: a product must always have a valid warehouse.
  const products = await db.list<Product>("products");
  const inUse = products.filter((p) => p.warehouseId === id).length;
  if (inUse > 0) {
    throw new Error(
      `${inUse} product${inUse === 1 ? "" : "s"} still ship from this warehouse. Reassign them first.`,
    );
  }

  await db.remove("warehouses", id);
  await audit(user.id, "warehouse.delete", id);
  revalidatePath("/admin/warehouses");
}
