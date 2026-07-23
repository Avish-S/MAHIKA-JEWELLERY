/**
 * Mahika Jewellery — domain model (Spec Doc 3A §Database, Addendum V2).
 *
 * Conventions:
 *  - Every document carries audit fields (createdAt, updatedAt, createdBy).
 *  - All money is an integer count of PAISE. Never store money as a float.
 *  - Ids are document ids (strings).
 */

export interface AuditFields {
  createdAt: string;
  updatedAt: string;
  createdBy?: string | null;
}

/* ============================================================== Taxonomy === */

export interface Category extends AuditFields {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  /** Icon shown in the homepage category rail. */
  icon?: string;
  parentId?: string | null;
  order: number;
  visible: boolean;
  seo?: Seo;
}

export interface Collection extends AuditFields {
  id: string;
  name: string;
  slug: string;
  description?: string;
  image?: string;
  order: number;
  visible: boolean;
  featured: boolean;
  seo?: Seo;
}

/* ======================================================= Dynamic filters === */

/**
 * Spec Doc 1A §9: "No hardcoded filters." Filter groups and their options are
 * created entirely by the admin. Products reference option *values* through
 * `Product.attributes`, keyed by the group's slug — so adding a new filter group
 * in admin requires no code change.
 */
export type FilterType =
  | "checkbox"
  | "radio"
  | "range"
  | "dropdown"
  | "color";

/**
 * Where a group's options come from.
 *  - `static`     — admin-managed FilterOption documents.
 *  - `categories` — derived from the categories collection at read time, so the
 *                   taxonomy stays the single source of truth (renaming a
 *                   category updates the filter automatically).
 *  - `collections`— same, for collections.
 */
export type FilterSource = "static" | "categories" | "collections";

export interface FilterGroup extends AuditFields {
  id: string;
  name: string;
  /**
   * Matching key. Two slugs are special-cased by the query engine:
   *  - `price` (with type `range`) matches Product.price
   *  - a group whose `source` is `categories`/`collections` matches
   *    Product.categoryId / Product.collectionIds
   * Every other slug matches `Product.attributes[slug]`.
   */
  slug: string;
  type: FilterType;
  source: FilterSource;
  order: number;
  visible: boolean;
  /** Empty means "applies to every category". */
  categoryIds: string[];
  /** Rendered collapsed in the sidebar. */
  collapsed?: boolean;
  /** For `range` groups only — bounds in paise for price, raw units otherwise. */
  range?: { min: number; max: number; step: number; unit?: string };
}

export interface FilterOption extends AuditFields {
  id: string;
  groupId: string;
  label: string;
  value: string;
  order: number;
  visible: boolean;
  /** For `color` type groups. */
  colorHex?: string;
}

/* =============================================================== Product === */

export interface Seo {
  title?: string;
  description?: string;
  keywords?: string[];
}

export interface ProductImage {
  url: string;
  alt: string;
  /** Sort order within the gallery; 0 is the primary image. */
  order: number;
}

/** Package dimensions in centimetres, used for shipping rate calculation. */
export interface Dimensions {
  lengthCm: number;
  widthCm: number;
  heightCm: number;
}

export interface Variant {
  id: string;
  /** e.g. "Size", "Length" */
  name: string;
  /** e.g. "16 inch" */
  value: string;
  sku: string;
  /** Price delta in paise applied on top of the base price. */
  priceDelta: number;
  stock: number;
}

export type ProductStatus = "active" | "draft" | "archived";

export interface Product extends AuditFields {
  id: string;
  title: string;
  slug: string;
  subtitle?: string;
  description: string;
  sku: string;
  categoryId: string;
  collectionIds: string[];
  images: ProductImage[];
  /** Product video URLs (Supabase Storage or any CDN). Shown in the gallery. */
  videos: string[];

  /** Fulfilment warehouse this product ships from (Multi-warehouse support). */
  warehouseId: string;

  /** Selling price, paise. */
  price: number;
  /** Maximum retail price (strike-through), paise. 0 when there is no discount. */
  mrp: number;
  /** GST percentage, e.g. 3 for jewellery. Overrides the global default. */
  gstRate: number;

  stock: number;
  lowStockThreshold: number;

  /**
   * Dynamic filter values: { [filterGroupSlug]: optionValue[] }.
   * e.g. { material: ["kundan", "gold-plated"], occasion: ["wedding"] }
   */
  attributes: Record<string, string[]>;

  tags: string[];
  variants: Variant[];
  /** Admin-pinned related products; falls back to category/tag matching. */
  relatedIds: string[];

  /** Shipping weight in grams. */
  weightGrams?: number;
  /** Package dimensions in cm, used for shipping rate calculation. */
  dimensions?: Dimensions;
  ratingAvg: number;
  ratingCount: number;

  status: ProductStatus;
  featured: boolean;
  isNew: boolean;
  isBestSeller: boolean;

  seo?: Seo;
}

/* ============================================================ CMS: pages === */

/**
 * Spec Doc 1A §6: every homepage section can be reordered, hidden, renamed or
 * deleted from admin. The renderer switches on `type` and passes `config`
 * through, so admin can add sections without a deploy.
 */
export type SectionType =
  | "hero"
  | "trust_badges"
  | "category_rail"
  | "product_grid"
  | "feature_strip"
  | "promo_tiles"
  | "testimonials"
  | "newsletter"
  | "rich_text";

export interface HomepageSection extends AuditFields {
  id: string;
  type: SectionType;
  /** Admin-facing name in the homepage builder. */
  name: string;
  order: number;
  visible: boolean;
  config: Record<string, unknown>;
}

export interface HeroSlide {
  id: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  body?: string;
  ctaLabel?: string;
  ctaHref?: string;
  image: string;
  imageAlt: string;
  align?: "left" | "center" | "right";
}

export interface TrustBadge {
  id: string;
  icon: string;
  title: string;
  subtitle: string;
}

export interface PromoTile {
  id: string;
  title: string;
  subtitle?: string;
  ctaLabel: string;
  ctaHref: string;
  image: string;
  imageAlt: string;
}

export interface Testimonial {
  id: string;
  name: string;
  location?: string;
  rating: number;
  quote: string;
  avatar?: string;
}

/* ======================================================== CMS: chrome ====== */

export interface NavItem {
  id: string;
  label: string;
  href: string;
  order: number;
  visible: boolean;
  children?: NavItem[];
}

export interface FooterLink {
  id: string;
  label: string;
  href: string;
  order: number;
}

export interface FooterColumn {
  id: string;
  heading: string;
  order: number;
  links: FooterLink[];
}

export interface Navigation extends AuditFields {
  id: string;
  items: NavItem[];
}

export interface AnnouncementTicker {
  enabled: boolean;
  messages: string[];
  /** Left-hand greeting shown in the utility bar. */
  greeting?: string;
}

export interface PromoPopup {
  enabled: boolean;
  title: string;
  body: string;
  ctaLabel: string;
  ctaHref: string;
  image?: string;
  /** Delay before showing, ms. */
  delayMs: number;
  /** Don't show again for N days after dismissal. */
  dismissDays: number;
}

/* ============================================================== Settings === */

export interface Settings extends AuditFields {
  id: string;

  brand: {
    name: string;
    tagline: string;
    logo?: string;
    favicon?: string;
    footerBlurb: string;
  };

  contact: {
    email: string;
    phone: string;
    address: string;
    instagram?: string;
    facebook?: string;
    pinterest?: string;
    youtube?: string;
    whatsapp?: string;
  };

  tax: {
    /** Default GST % used when a product doesn't override it. */
    defaultGstRate: number;
    /** Whether displayed prices already include GST. */
    pricesIncludeGst: boolean;
    gstin?: string;
  };

  shipping: {
    /** Order subtotal (paise) above which shipping is free. */
    freeShippingThreshold: number;
    /** Flat rate (paise) applied below the threshold. */
    flatRate: number;
    /** Per-order handling fee, paise. */
    handlingFee: number;
    pickupPincode: string;
    estimatedDaysMin: number;
    estimatedDaysMax: number;
  };

  returns: {
    /** Days after delivery a return may be requested. */
    windowDays: number;
    policy: string;
  };

  announcement: AnnouncementTicker;
  popup: PromoPopup;
  footerColumns: FooterColumn[];
  seo: Seo;

  /** Payments toggle — when false the storefront runs in catalogue-only mode. */
  paymentsEnabled: boolean;
}

/* ============================================================ Warehouses === */

/**
 * A fulfilment location (Multi-warehouse support). Products ship from their
 * assigned warehouse; when an order spans warehouses it is split into one
 * shipment per warehouse, each dispatched from that warehouse's pickup point.
 */
export interface Warehouse extends AuditFields {
  id: string;
  name: string;
  /** Short code, e.g. "ASM". */
  code: string;
  /**
   * The pickup-location nickname registered in Shiprocket for this warehouse.
   * Passed as `pickup_location` when creating a shipment so it dispatches from
   * the correct address.
   */
  pickupNickname: string;
  contactName: string;
  phone: string;
  email: string;
  address: {
    line1: string;
    line2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  isDefault: boolean;
  active: boolean;
}

/* ========================================================= Inventory log === */

export type StockChangeReason =
  | "manual"
  | "product_edit"
  | "order"
  | "return"
  | "restock"
  | "cancellation";

/**
 * An immutable record of a single stock movement (Spec Doc 1B §Inventory:
 * "Restock history"). One is written for every change to a product's stock.
 */
export interface InventoryLog {
  id: string;
  productId: string;
  productTitle: string;
  variantId?: string;
  previousStock: number;
  newStock: number;
  /** Signed delta: newStock − previousStock. */
  change: number;
  reason: StockChangeReason;
  /** Free-text detail, e.g. the order number or a manual note. */
  note?: string;
  /** The admin who made the change; null for system/order-driven changes. */
  userId: string | null;
  userName?: string;
  at: string;
}

/* ================================================================= User ==== */

export type UserRole = "customer" | "staff" | "admin";

export interface Address {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2?: string;
  city: string;
  state: string;
  pincode: string;
  isDefault: boolean;
}

export interface User extends AuditFields {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  addresses: Address[];
  wishlist: string[];
}

/* ================================================================ Cart ===== */

export interface CartLine {
  productId: string;
  variantId?: string;
  quantity: number;
}

/** Server-computed money breakdown. Never trust client totals. */
export interface CartTotals {
  subtotal: number;
  discount: number;
  taxable: number;
  gst: number;
  shipping: number;
  handling: number;
  total: number;
  couponCode?: string;
}

/* =============================================================== Orders ==== */

export type OrderStatus =
  | "pending_payment"
  | "confirmed"
  | "packed"
  | "shipped"
  | "out_for_delivery"
  | "delivered"
  | "cancelled"
  | "returned";

export interface OrderItem {
  productId: string;
  variantId?: string;
  title: string;
  image: string;
  sku: string;
  /** Unit price at time of purchase, paise. Snapshotted — never re-read. */
  price: number;
  quantity: number;
  gstRate: number;
}

export interface OrderEvent {
  status: OrderStatus;
  at: string;
  note?: string;
}

/**
 * A single shipment within an order. An order that spans multiple warehouses is
 * split into one shipment per warehouse, each dispatched from that warehouse's
 * Shiprocket pickup location (Multi-warehouse support).
 */
export interface OrderShipment {
  id: string;
  warehouseId: string;
  warehouseName: string;
  /** Shiprocket pickup-location nickname to dispatch from. */
  pickupNickname: string;
  /** The order items fulfilled by this shipment. */
  items: { productId: string; variantId?: string; quantity: number }[];
  provider: "shiprocket" | "mock";
  shipmentId?: string;
  awb?: string;
  courier?: string;
  trackingUrl?: string;
  estimatedDelivery?: string;
  /** Per-shipment status (a split order can have shipments at different stages). */
  status: OrderStatus;
}

export interface Order extends AuditFields {
  id: string;
  orderNumber: string;
  userId: string | null;
  email: string;
  phone: string;
  items: OrderItem[];
  totals: CartTotals;
  address: Address;
  /** Overall order status (the least-advanced shipment when split). */
  status: OrderStatus;
  timeline: OrderEvent[];

  payment: {
    provider: "razorpay" | "mock";
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    verifiedAt?: string;
    status: "created" | "paid" | "failed" | "refunded";
  };

  /** One entry per warehouse the order ships from. */
  shipments: OrderShipment[];

  notes?: string;
  archived: boolean;
}

/* ============================================================== Coupons ==== */

export interface Coupon extends AuditFields {
  id: string;
  code: string;
  description?: string;
  type: "percent" | "flat";
  /** Percent (0-100) or flat amount in paise. */
  value: number;
  /** Cap on the discount for percent coupons, paise. 0 = uncapped. */
  maxDiscount: number;
  /** Minimum cart subtotal, paise. */
  minOrderValue: number;
  /** Empty = applies to all categories. */
  categoryIds: string[];
  usageLimit: number;
  usedCount: number;
  /** Per-user cap. 0 = unlimited. */
  perUserLimit: number;
  startsAt: string;
  expiresAt: string;
  active: boolean;
}

/* ============================================================== Reviews ==== */

export interface Review extends AuditFields {
  id: string;
  productId: string;
  userId: string | null;
  name: string;
  rating: number;
  title?: string;
  body: string;
  approved: boolean;
  verifiedPurchase: boolean;
}

/* ============================================================== Returns ==== */

export type ReturnStatus =
  | "requested"
  | "approved"
  | "rejected"
  | "picked_up"
  | "inspected"
  | "refunded";

export interface ReturnRequest extends AuditFields {
  id: string;
  orderId: string;
  userId: string | null;
  items: { productId: string; variantId?: string; quantity: number }[];
  reason: string;
  status: ReturnStatus;
  timeline: { status: ReturnStatus; at: string; note?: string }[];
  refundAmount?: number;
  adminNote?: string;
}

/* ======================================================== Notifications ==== */

export interface Notification extends AuditFields {
  id: string;
  userId: string | null;
  type: "order" | "shipping" | "offer" | "return" | "system";
  title: string;
  body: string;
  href?: string;
  read: boolean;
}

/* ============================================================ Query DTOs === */

export interface ProductQuery {
  categorySlug?: string;
  collectionSlug?: string;
  search?: string;
  /** { [filterGroupSlug]: optionValue[] } */
  attributes?: Record<string, string[]>;
  minPrice?: number;
  maxPrice?: number;
  sort?: ProductSort;
  page?: number;
  perPage?: number;
  featured?: boolean;
  isNew?: boolean;
  isBestSeller?: boolean;
  status?: ProductStatus | "any";
}

export type ProductSort =
  | "newest"
  | "price_asc"
  | "price_desc"
  | "rating"
  | "popular";

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  perPage: number;
  totalPages: number;
}
