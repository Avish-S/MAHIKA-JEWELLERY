import * as img from "@/data/images";
import type {
  Category,
  Collection,
  Coupon,
  FilterGroup,
  FilterOption,
  HomepageSection,
  Navigation,
  Product,
  Review,
  Settings,
  Warehouse,
} from "@/types";
import { slugify } from "@/lib/utils";

/**
 * Seed content for a fresh install. This is *initial* data only — once it is
 * loaded, every value here is editable from the Admin CMS. Nothing in the app
 * reads this file at render time (Spec: "do not hardcode business content").
 */

const NOW = "2026-01-01T00:00:00.000Z";
const audit = { createdAt: NOW, updatedAt: NOW, createdBy: "seed" };

/* ============================================================ Categories === */

const cat = (
  name: string,
  icon: img.PhotoKey,
  order: number,
  description: string,
): Category => ({
  id: `cat_${slugify(name)}`,
  name,
  slug: slugify(name),
  description,
  icon: img.thumb(icon),
  image: img.banner(icon),
  parentId: null,
  order,
  visible: true,
  seo: { title: `${name} — Mahika Jewellery`, description },
  ...audit,
});

export const categories: Category[] = [
  cat("Necklaces", "layeredNecklace", 1, "Statement and everyday necklaces, handcrafted to drape beautifully."),
  cat("Earrings", "stoneEarrings", 2, "Jhumkas, studs and drops for every occasion."),
  cat("Mangalsutra", "daintyNecklace", 3, "Timeless mangalsutras that honour tradition with a modern line."),
  cat("Bangles", "goldHoops", 4, "Kadas and bangles finished with a jeweller's precision."),
  cat("Rings", "goldRings", 5, "Cocktail, solitaire and stacking rings."),
  cat("Bracelets", "chainBracelet", 6, "Delicate chains and stone-studded bracelets."),
  cat("Hair Accessories", "pearlNecklace", 7, "Pins, maang tikkas and hair jewellery."),
  cat("Sets", "pendantModel", 8, "Complete sets, styled and ready to wear."),
];

const byName = (n: string) => `cat_${slugify(n)}`;

/* ============================================================ Warehouses === */

export const warehouses: Warehouse[] = [
  {
    id: "wh_assam",
    name: "Assam Warehouse",
    code: "ASM",
    pickupNickname: "Assam",
    contactName: "Mahika Jewellery — Assam",
    phone: "+91 98765 43210",
    email: "jewellerymahika@gmail.com",
    address: {
      line1: "Fancy Bazar",
      city: "Guwahati",
      state: "Assam",
      pincode: "781001",
    },
    isDefault: true,
    active: true,
    ...audit,
  },
  {
    id: "wh_rajasthan",
    name: "Rajasthan Warehouse",
    code: "RJ",
    pickupNickname: "Rajasthan",
    contactName: "Mahika Jewellery — Rajasthan",
    phone: "+91 98765 43210",
    email: "jewellerymahika@gmail.com",
    address: {
      line1: "Johari Bazar",
      city: "Jaipur",
      state: "Rajasthan",
      pincode: "302003",
    },
    isDefault: false,
    active: true,
    ...audit,
  },
];

/* =========================================================== Collections === */

export const collections: Collection[] = [
  {
    id: "col_wedding",
    name: "Wedding Collection",
    slug: "wedding-collection",
    description: "Timeless jewellery for your special day.",
    image: img.tile("layeredNecklace"),
    order: 1,
    visible: true,
    featured: true,
    ...audit,
  },
  {
    id: "col_saree_premium",
    name: "Saree Premium",
    slug: "saree-premium",
    description: "Exquisite jewellery crafted to complement every saree.",
    image: img.tile("pendantModel"),
    order: 2,
    visible: true,
    featured: true,
    ...audit,
  },
  {
    id: "col_everyday",
    name: "Everyday Elegance",
    slug: "everyday-elegance",
    description: "Light, wearable pieces for every day.",
    image: img.tile("daintyNecklace"),
    order: 3,
    visible: true,
    featured: true,
    ...audit,
  },
  {
    id: "col_festive",
    name: "Festive Edit",
    slug: "festive-edit",
    description: "Celebrate the season in radiant detail.",
    image: img.tile("goldEarrings"),
    order: 4,
    visible: true,
    featured: false,
    ...audit,
  },
];

/* ======================================================== Filter groups === */

export const filterGroups: FilterGroup[] = [
  {
    id: "fg_category",
    name: "Category",
    slug: "category",
    type: "checkbox",
    source: "categories",
    order: 1,
    visible: true,
    categoryIds: [],
    ...audit,
  },
  {
    id: "fg_price",
    name: "Price Range",
    slug: "price",
    type: "range",
    source: "static",
    order: 2,
    visible: true,
    categoryIds: [],
    range: { min: 50000, max: 2500000, step: 50000, unit: "₹" },
    ...audit,
  },
  {
    id: "fg_material",
    name: "Material",
    slug: "material",
    type: "checkbox",
    source: "static",
    order: 3,
    visible: true,
    categoryIds: [],
    ...audit,
  },
  {
    id: "fg_occasion",
    name: "Occasion",
    slug: "occasion",
    type: "checkbox",
    source: "static",
    order: 4,
    visible: true,
    categoryIds: [],
    ...audit,
  },
  {
    id: "fg_collection",
    name: "Collection",
    slug: "collection",
    type: "checkbox",
    source: "collections",
    order: 5,
    visible: true,
    categoryIds: [],
    collapsed: true,
    ...audit,
  },
];

const opt = (
  groupId: string,
  label: string,
  order: number,
  colorHex?: string,
): FilterOption => ({
  id: `fo_${groupId}_${slugify(label)}`,
  groupId,
  label,
  value: slugify(label),
  order,
  visible: true,
  colorHex,
  ...audit,
});

export const filterOptions: FilterOption[] = [
  ...["Gold Plated", "Silver", "Rose Gold", "Kundan", "Polki", "Pearl", "Moissanite"].map(
    (l, i) => opt("fg_material", l, i + 1),
  ),
  ...["Wedding", "Festive", "Party", "Casual", "Traditional"].map((l, i) =>
    opt("fg_occasion", l, i + 1),
  ),
];

/* ============================================================= Products === */

type SeedProduct = {
  title: string;
  category: string;
  price: number;
  mrp?: number;
  photo: img.PhotoKey;
  material: string[];
  occasion: string[];
  rating: number;
  ratingCount: number;
  stock: number;
  collections?: string[];
  featured?: boolean;
  isNew?: boolean;
  isBestSeller?: boolean;
  weight?: number;
  description: string;
};

/** Prices are written in rupees here and converted to paise below. */
const seedProducts: SeedProduct[] = [
  {
    title: "Kundan Emerald Necklace Set",
    category: "Necklaces",
    price: 6450,
    mrp: 8600,
    photo: "layeredNecklace",
    material: ["Kundan", "Gold Plated"],
    occasion: ["Wedding", "Traditional"],
    rating: 4.6,
    ratingCount: 24,
    stock: 12,
    collections: ["col_wedding", "col_saree_premium"],
    featured: true,
    isNew: true,
    isBestSeller: true,
    weight: 48,
    description:
      "A regal kundan necklace set with emerald drops, hand-set stone by stone. The piece is finished in 22kt gold plating over a brass base and arrives with matching earrings in a Mahika keepsake box.",
  },
  {
    title: "Polki Pearl Drop Earrings",
    category: "Earrings",
    price: 3250,
    mrp: 4100,
    photo: "stoneEarrings",
    material: ["Polki", "Pearl"],
    occasion: ["Wedding", "Festive"],
    rating: 4.5,
    ratingCount: 18,
    stock: 20,
    collections: ["col_wedding", "col_festive"],
    featured: true,
    isNew: true,
    weight: 12,
    description:
      "Uncut polki stones frame a freshwater pearl drop. Light enough to wear through a long evening, with a secure screw-back fitting.",
  },
  {
    title: "Classic Mangalsutra",
    category: "Mangalsutra",
    price: 2850,
    photo: "daintyNecklace",
    material: ["Gold Plated"],
    occasion: ["Traditional", "Casual"],
    rating: 5,
    ratingCount: 32,
    stock: 30,
    collections: ["col_everyday"],
    featured: true,
    isBestSeller: true,
    weight: 9,
    description:
      "A slim black-bead mangalsutra with a understated gold-plated pendant — designed to be worn every day without a second thought.",
  },
  {
    title: "Gold Plated Bangles",
    category: "Bangles",
    price: 2150,
    mrp: 2800,
    photo: "goldHoops",
    material: ["Gold Plated"],
    occasion: ["Festive", "Traditional"],
    rating: 4.4,
    ratingCount: 16,
    stock: 18,
    collections: ["col_festive"],
    featured: true,
    weight: 34,
    description:
      "A pair of gold-plated bangles with a fine cut-work band. Sold as a set of two; specify your size at checkout.",
  },
  {
    title: "Floral Kundan Ring",
    category: "Rings",
    price: 1750,
    photo: "goldRings",
    material: ["Kundan", "Gold Plated"],
    occasion: ["Party", "Festive"],
    rating: 4.3,
    ratingCount: 12,
    stock: 25,
    featured: true,
    weight: 6,
    description:
      "A floral kundan cocktail ring with an adjustable shank, so it sits comfortably on any finger.",
  },
  {
    title: "Stone Studded Bracelet",
    category: "Bracelets",
    price: 2350,
    mrp: 2900,
    photo: "diamondBracelet",
    material: ["Moissanite", "Silver"],
    occasion: ["Party", "Wedding"],
    rating: 4.5,
    ratingCount: 9,
    stock: 14,
    featured: true,
    weight: 15,
    description:
      "Brilliant-cut moissanite set in rhodium-finished silver. A clean line of light that reads as understated, not loud.",
  },
  {
    title: "Pearl Hair Pin",
    category: "Hair Accessories",
    price: 1250,
    photo: "pearlNecklace",
    material: ["Pearl"],
    occasion: ["Wedding", "Party"],
    rating: 4.4,
    ratingCount: 7,
    stock: 40,
    featured: true,
    isNew: true,
    weight: 5,
    description:
      "A spray of freshwater pearls on a fine pin — the finishing touch to a bun or a braid.",
  },
  {
    title: "Premium Necklace Set",
    category: "Sets",
    price: 7850,
    mrp: 9900,
    photo: "pendantModel",
    material: ["Kundan", "Pearl", "Gold Plated"],
    occasion: ["Wedding"],
    rating: 4.7,
    ratingCount: 21,
    stock: 8,
    collections: ["col_wedding", "col_saree_premium"],
    featured: true,
    isBestSeller: true,
    weight: 62,
    description:
      "Our most complete bridal set: necklace, earrings and maang tikka, unified by a kundan and pearl motif that catches light from every angle.",
  },
  {
    title: "Rose Gold Solitaire Ring",
    category: "Rings",
    price: 4250,
    mrp: 5200,
    photo: "diamondRing",
    material: ["Rose Gold", "Moissanite"],
    occasion: ["Party", "Casual"],
    rating: 4.8,
    ratingCount: 41,
    stock: 10,
    collections: ["col_everyday"],
    isBestSeller: true,
    weight: 7,
    description:
      "A single moissanite solitaire on a rose-gold band. Quiet, precise and made to last.",
  },
  {
    title: "Silver Pendant Chain",
    category: "Necklaces",
    price: 1950,
    photo: "silverPendant",
    material: ["Silver"],
    occasion: ["Casual", "Party"],
    rating: 4.2,
    ratingCount: 15,
    stock: 35,
    collections: ["col_everyday"],
    isNew: true,
    weight: 8,
    description:
      "A pavé-set square pendant on a fine box chain in 925 sterling silver.",
  },
  {
    title: "Gold Hoop Earrings",
    category: "Earrings",
    price: 1650,
    mrp: 2200,
    photo: "goldEarrings",
    material: ["Gold Plated"],
    occasion: ["Casual", "Party"],
    rating: 4.5,
    ratingCount: 28,
    stock: 45,
    collections: ["col_everyday"],
    isBestSeller: true,
    weight: 10,
    description:
      "Everyday gold hoops with a hinged closure — the pair you will reach for without thinking.",
  },
  {
    title: "Layered Chain Bracelet",
    category: "Bracelets",
    price: 2750,
    photo: "chainBracelet",
    material: ["Gold Plated"],
    occasion: ["Casual", "Party"],
    rating: 4.3,
    ratingCount: 11,
    stock: 22,
    isNew: true,
    weight: 18,
    description:
      "A chunky curb chain softened by a rounded link profile, with an adjustable extender.",
  },
  {
    title: "Pearl Strand Necklace",
    category: "Necklaces",
    price: 5450,
    mrp: 6800,
    photo: "pearlNecklace",
    material: ["Pearl"],
    occasion: ["Wedding", "Traditional"],
    rating: 4.9,
    ratingCount: 37,
    stock: 6,
    collections: ["col_wedding"],
    isBestSeller: true,
    featured: true,
    weight: 40,
    description:
      "Hand-knotted freshwater pearls, graduated and finished with a silver clasp. A piece that outlives trends.",
  },
  {
    title: "Delicate Wrist Bracelet",
    category: "Bracelets",
    price: 1450,
    photo: "wristBracelet",
    material: ["Rose Gold"],
    occasion: ["Casual"],
    rating: 4.1,
    ratingCount: 8,
    stock: 50,
    collections: ["col_everyday"],
    isNew: true,
    weight: 4,
    description:
      "A whisper-thin rose-gold chain that layers well and disappears under a sleeve.",
  },
  {
    title: "Bridal Kundan Set",
    category: "Sets",
    price: 12500,
    mrp: 15800,
    photo: "layeredNecklace",
    material: ["Kundan", "Polki"],
    occasion: ["Wedding", "Traditional"],
    rating: 4.8,
    ratingCount: 19,
    stock: 4,
    collections: ["col_wedding", "col_saree_premium"],
    featured: true,
    weight: 95,
    description:
      "A full bridal suite in kundan and polki — necklace, choker, earrings and tikka, presented in a lined box.",
  },
  {
    title: "Emerald Stud Earrings",
    category: "Earrings",
    price: 2450,
    photo: "stoneEarrings",
    material: ["Gold Plated"],
    occasion: ["Festive", "Traditional"],
    rating: 4.4,
    ratingCount: 22,
    stock: 28,
    collections: ["col_festive"],
    weight: 6,
    description:
      "A green stone in a beaded gold-plated bezel. Small, saturated and endlessly wearable.",
  },
  {
    title: "Temple Design Mangalsutra",
    category: "Mangalsutra",
    price: 4650,
    mrp: 5800,
    photo: "daintyNecklace",
    material: ["Gold Plated", "Kundan"],
    occasion: ["Traditional", "Wedding"],
    rating: 4.6,
    ratingCount: 14,
    stock: 11,
    collections: ["col_saree_premium"],
    weight: 22,
    description:
      "A temple-motif pendant on a double black-bead chain, drawing on South Indian goldsmithing.",
  },
  {
    title: "Statement Cocktail Ring",
    category: "Rings",
    price: 3150,
    photo: "goldRings",
    material: ["Moissanite", "Gold Plated"],
    occasion: ["Party"],
    rating: 4.2,
    ratingCount: 6,
    stock: 16,
    isNew: true,
    weight: 11,
    description:
      "An oversized stone on a slim band — deliberately imbalanced, which is the point.",
  },
  {
    title: "Kada Bangle Pair",
    category: "Bangles",
    price: 5250,
    mrp: 6400,
    photo: "goldHoops",
    material: ["Gold Plated", "Kundan"],
    occasion: ["Wedding", "Festive"],
    rating: 4.7,
    ratingCount: 17,
    stock: 9,
    collections: ["col_wedding"],
    isBestSeller: true,
    weight: 58,
    description:
      "Broad kundan kadas with a hinged opening, so they slide on without a struggle.",
  },
  {
    title: "Maang Tikka",
    category: "Hair Accessories",
    price: 2250,
    photo: "goldEarrings",
    material: ["Kundan", "Pearl"],
    occasion: ["Wedding", "Traditional"],
    rating: 4.5,
    ratingCount: 13,
    stock: 20,
    collections: ["col_wedding"],
    weight: 14,
    description:
      "A kundan maang tikka with a pearl drop and a comfortable hair hook.",
  },
  {
    title: "Diamond Look Necklace",
    category: "Necklaces",
    price: 8950,
    mrp: 11200,
    photo: "diamondBracelet",
    material: ["Moissanite", "Silver"],
    occasion: ["Wedding", "Party"],
    rating: 4.8,
    ratingCount: 26,
    stock: 5,
    collections: ["col_wedding"],
    featured: true,
    weight: 52,
    description:
      "Moissanite in a rhodium setting reads as a diamond rivière at a fraction of the weight — on the neck and on the bill.",
  },
  {
    title: "Pearl Drop Pendant",
    category: "Sets",
    price: 3450,
    photo: "silverPendant",
    material: ["Pearl", "Silver"],
    occasion: ["Casual", "Party"],
    rating: 4.3,
    ratingCount: 10,
    stock: 24,
    collections: ["col_everyday"],
    isNew: true,
    weight: 12,
    description:
      "A single baroque pearl suspended from a silver bail, with matching studs.",
  },
  {
    title: "Antique Finish Jhumka",
    category: "Earrings",
    price: 2950,
    mrp: 3600,
    photo: "goldEarrings",
    material: ["Gold Plated", "Pearl"],
    occasion: ["Festive", "Traditional"],
    rating: 4.6,
    ratingCount: 31,
    stock: 26,
    collections: ["col_festive", "col_saree_premium"],
    isBestSeller: true,
    weight: 20,
    description:
      "Dome jhumkas in an oxidised antique finish, edged with tiny pearls that move as you do.",
  },
  {
    title: "Minimal Stack Rings",
    category: "Rings",
    price: 1150,
    photo: "goldRings",
    material: ["Gold Plated", "Rose Gold"],
    occasion: ["Casual"],
    rating: 4.0,
    ratingCount: 9,
    stock: 60,
    collections: ["col_everyday"],
    weight: 3,
    description:
      "A set of three fine bands — plain, twisted and beaded — meant to be worn together.",
  },
];

export const products: Product[] = seedProducts.map((p, i) => {
  const slug = slugify(p.title);

  // The primary shot may also appear in the filler set — de-duplicate so a
  // product never lists the same photo twice (which would also collide as a
  // React key in the gallery).
  const gallery = [
    ...new Set<img.PhotoKey>([
      p.photo,
      "pendantModel",
      "goldRings",
      "pearlNecklace",
    ]),
  ];

  return {
    id: `prd_${slug}`,
    title: p.title,
    slug,
    description: p.description,
    sku: `MHK-${String(i + 1).padStart(4, "0")}`,
    categoryId: byName(p.category),
    collectionIds: p.collections ?? [],
    images: gallery.map((k, order) => ({
      url: img.product(k),
      alt: `${p.title} — view ${order + 1}`,
      order,
    })),
    videos: [],
    // Alternate warehouses so a seeded multi-warehouse order is easy to test:
    // even-indexed products ship from Assam, odd from Rajasthan.
    warehouseId: i % 2 === 0 ? "wh_assam" : "wh_rajasthan",
    price: p.price * 100,
    mrp: (p.mrp ?? 0) * 100,
    gstRate: 3,
    stock: p.stock,
    lowStockThreshold: 5,
    attributes: {
      material: p.material.map(slugify),
      occasion: p.occasion.map(slugify),
    },
    tags: [...p.material, ...p.occasion, p.category].map(slugify),
    variants: [],
    relatedIds: [],
    weightGrams: p.weight,
    dimensions: { lengthCm: 12, widthCm: 10, heightCm: 5 },
    ratingAvg: p.rating,
    ratingCount: p.ratingCount,
    status: "active" as const,
    featured: p.featured ?? false,
    isNew: p.isNew ?? false,
    isBestSeller: p.isBestSeller ?? false,
    seo: {
      title: `${p.title} — Mahika Jewellery`,
      description: p.description.slice(0, 155),
    },
    ...audit,
  };
});

/* ============================================================== Reviews === */

const reviewSeeds: [string, string, number, string, string][] = [
  ["Kundan Emerald Necklace Set", "Ananya Iyer", 5, "Stunning in person", "The emeralds have real depth to them. Wore it to my sister's wedding and it drew compliments all night."],
  ["Kundan Emerald Necklace Set", "Priya Menon", 4, "Beautiful, slightly heavy", "Gorgeous craftsmanship. It is on the heavier side for a long function, but worth it."],
  ["Classic Mangalsutra", "Divya Rao", 5, "Perfect for daily wear", "Light enough that I forget I have it on. The plating has held up for four months now."],
  ["Polki Pearl Drop Earrings", "Sneha Kulkarni", 5, "Exactly as pictured", "Delicate and well finished. The screw backs are secure."],
  ["Premium Necklace Set", "Meera Nair", 5, "Worth every rupee", "Bought this for my engagement. The box and packaging alone feel premium."],
  ["Rose Gold Solitaire Ring", "Kavya Shah", 5, "Looks like a real diamond", "Nobody can tell it is moissanite. Brilliant sparkle."],
];

export const reviews: Review[] = reviewSeeds.map(([title, name, rating, rTitle, body], i) => ({
  id: `rev_${i + 1}`,
  productId: `prd_${slugify(title)}`,
  userId: null,
  name,
  rating,
  title: rTitle,
  body,
  approved: true,
  verifiedPurchase: true,
  ...audit,
}));

/* ============================================================== Coupons === */

export const coupons: Coupon[] = [
  {
    id: "cpn_welcome10",
    code: "WELCOME10",
    description: "10% off your first order",
    type: "percent",
    value: 10,
    maxDiscount: 100000,
    minOrderValue: 200000,
    categoryIds: [],
    usageLimit: 1000,
    usedCount: 0,
    perUserLimit: 1,
    startsAt: NOW,
    expiresAt: "2027-12-31T23:59:59.000Z",
    active: true,
    ...audit,
  },
  {
    id: "cpn_festive500",
    code: "FESTIVE500",
    description: "₹500 off on orders above ₹5,000",
    type: "flat",
    value: 50000,
    maxDiscount: 0,
    minOrderValue: 500000,
    categoryIds: [],
    usageLimit: 500,
    usedCount: 0,
    perUserLimit: 2,
    startsAt: NOW,
    expiresAt: "2027-12-31T23:59:59.000Z",
    active: true,
    ...audit,
  },
];

/* =========================================================== Navigation === */

export const navigation: Navigation = {
  id: "main",
  items: [
    { id: "nav_home", label: "Home", href: "/", order: 1, visible: true },
    {
      id: "nav_shop",
      label: "Shop",
      href: "/catalogue",
      order: 2,
      visible: true,
      children: categories.map((c, i) => ({
        id: `nav_shop_${c.slug}`,
        label: c.name,
        href: `/category/${c.slug}`,
        order: i + 1,
        visible: true,
      })),
    },
    {
      id: "nav_collections",
      label: "Collections",
      href: "/collections",
      order: 3,
      visible: true,
      children: collections.map((c, i) => ({
        id: `nav_col_${c.slug}`,
        label: c.name,
        href: `/collections/${c.slug}`,
        order: i + 1,
        visible: true,
      })),
    },
    { id: "nav_catalogue", label: "Catalogue", href: "/catalogue", order: 4, visible: true },
    { id: "nav_new", label: "New Arrivals", href: "/catalogue?new=1", order: 5, visible: true },
    { id: "nav_best", label: "Best Sellers", href: "/catalogue?best=1", order: 6, visible: true },
    { id: "nav_about", label: "About Us", href: "/about", order: 7, visible: true },
    { id: "nav_contact", label: "Contact Us", href: "/contact", order: 8, visible: true },
  ],
  ...audit,
};

/* ============================================================= Settings === */

export const settings: Settings = {
  id: "global",
  brand: {
    name: "Mahika Jewellery",
    tagline: "Elegance Woven in Every Detail",
    footerBlurb:
      "Mahika Jewellery is your destination for premium, elegant and timeless jewellery crafted with perfection.",
  },
  contact: {
    email: "jewellerymahika@gmail.com",
    phone: "+91 98765 43210",
    address: "Mumbai, Maharashtra, India",
    instagram: "@mahikajewellery",
    facebook: "mahikajewellery",
    pinterest: "mahikajewellery",
    youtube: "mahikajewellery",
    whatsapp: "919876543210",
  },
  tax: {
    defaultGstRate: 3,
    pricesIncludeGst: true,
    gstin: "27AAAAA0000A1Z5",
  },
  shipping: {
    freeShippingThreshold: 199900,
    flatRate: 9900,
    handlingFee: 0,
    pickupPincode: "400001",
    estimatedDaysMin: 3,
    estimatedDaysMax: 7,
  },
  returns: {
    windowDays: 7,
    policy:
      "Returns are accepted within 7 days of delivery for unworn items in their original packaging. Made-to-order and personalised pieces are final sale.",
  },
  announcement: {
    enabled: true,
    greeting: "Welcome to Mahika Jewellery",
    messages: [
      "Free shipping on all orders above ₹1,999",
      "7-day easy returns & exchange",
      "Certified & hallmarked jewellery",
    ],
  },
  popup: {
    enabled: true,
    title: "Get 10% off your first order",
    body: "Join the Mahika list for early access to new collections and festive offers.",
    ctaLabel: "Claim Offer",
    ctaHref: "/catalogue",
    delayMs: 6000,
    dismissDays: 7,
  },
  footerColumns: [
    {
      id: "fc_quick",
      heading: "Quick Links",
      order: 1,
      links: [
        { id: "fl_about", label: "About Us", href: "/about", order: 1 },
        { id: "fl_collections", label: "Our Collections", href: "/collections", order: 2 },
        { id: "fl_shipping", label: "Shipping & Delivery", href: "/policies/shipping", order: 3 },
        { id: "fl_returns", label: "Returns & Exchange", href: "/policies/returns", order: 4 },
        { id: "fl_terms", label: "Terms & Conditions", href: "/policies/terms", order: 5 },
        { id: "fl_privacy", label: "Privacy Policy", href: "/policies/privacy", order: 6 },
      ],
    },
    {
      id: "fc_help",
      heading: "Help & Support",
      order: 2,
      links: [
        { id: "fl_faq", label: "FAQ's", href: "/faq", order: 1 },
        { id: "fl_track", label: "Track Your Order", href: "/account/orders", order: 2 },
        { id: "fl_payment", label: "Payment Options", href: "/policies/payments", order: 3 },
        { id: "fl_bulk", label: "Bulk Orders", href: "/contact", order: 4 },
        { id: "fl_care", label: "Jewellery Care", href: "/jewellery-care", order: 5 },
      ],
    },
  ],
  seo: {
    title: "Mahika Jewellery — Premium Handcrafted Jewellery",
    description:
      "Shop premium, elegant and timeless jewellery. Certified, hallmarked and delivered worldwide.",
    keywords: ["jewellery", "kundan", "polki", "mangalsutra", "bridal jewellery"],
  },
  paymentsEnabled: true,
  ...audit,
};

/* ==================================================== Homepage sections === */

export const homepageSections: HomepageSection[] = [
  {
    id: "sec_hero",
    type: "hero",
    name: "Hero Carousel",
    order: 1,
    visible: true,
    config: {
      autoplayMs: 6000,
      slides: [
        {
          id: "slide_1",
          title: "Saree Premium",
          subtitle: "Elegance Woven in Every Detail",
          body: "Exquisite jewellery crafted to complement every saree & celebrate your grace.",
          ctaLabel: "Shop Now",
          ctaHref: "/collections/saree-premium",
          image: img.banner("layeredNecklace"),
          imageAlt: "Kundan necklace set on a dark green presentation box",
          align: "left",
        },
        {
          id: "slide_2",
          title: "Bridal Heirlooms",
          subtitle: "For The Day You'll Never Forget",
          body: "Hand-set kundan and polki sets, finished by artisans over weeks, not hours.",
          ctaLabel: "Explore Bridal",
          ctaHref: "/collections/wedding-collection",
          image: img.banner("pendantModel"),
          imageAlt: "Model wearing a gold pendant necklace",
          align: "left",
        },
        {
          id: "slide_3",
          title: "Everyday Elegance",
          subtitle: "Light Enough To Forget You're Wearing It",
          body: "Delicate chains, hoops and stacking rings designed for every single day.",
          ctaLabel: "Shop Everyday",
          ctaHref: "/collections/everyday-elegance",
          image: img.banner("daintyNecklace"),
          imageAlt: "Fine gold chain necklace worn with a white shirt",
          align: "left",
        },
      ],
    },
    ...audit,
  },
  {
    id: "sec_trust",
    type: "trust_badges",
    name: "Trust Badges",
    order: 2,
    visible: true,
    config: {
      badges: [
        { id: "tb_1", icon: "gem", title: "Premium Quality", subtitle: "Finest Craftsmanship" },
        { id: "tb_2", icon: "badge-check", title: "Certified Jewellery", subtitle: "Authentic & Hallmarked" },
        { id: "tb_3", icon: "lock", title: "Secure Shopping", subtitle: "Safe & Trusted" },
        { id: "tb_4", icon: "globe", title: "Worldwide Shipping", subtitle: "Delivering Elegance" },
      ],
    },
    ...audit,
  },
  {
    id: "sec_categories",
    type: "category_rail",
    name: "Shop by Category",
    order: 3,
    visible: true,
    config: { showAll: true, categoryIds: [] },
    ...audit,
  },
  {
    id: "sec_catalogue",
    type: "product_grid",
    name: "Product Catalogue",
    order: 4,
    visible: true,
    config: {
      title: "",
      source: "all",
      perPage: 12,
      showFilters: true,
      showSort: true,
      showViewToggle: true,
    },
    ...audit,
  },
  {
    id: "sec_features",
    type: "feature_strip",
    name: "Feature Strip",
    order: 5,
    visible: true,
    config: {
      features: [
        { id: "ft_1", icon: "rotate-ccw", title: "7 Days Return", subtitle: "Easy Returns & Exchange" },
        { id: "ft_2", icon: "truck", title: "Free Shipping", subtitle: "On Orders Above ₹1999" },
        { id: "ft_3", icon: "percent", title: "Special Discounts", subtitle: "For Bulk & Wedding Orders" },
        { id: "ft_4", icon: "headphones", title: "Customer Support", subtitle: "+91 98765 43210" },
      ],
    },
    ...audit,
  },
  {
    id: "sec_promos",
    type: "promo_tiles",
    name: "Promotional Tiles",
    order: 6,
    visible: true,
    config: {
      tiles: [
        {
          id: "pt_1",
          title: "New Arrivals",
          subtitle: "Explore The Latest Designs",
          ctaLabel: "Shop Now",
          ctaHref: "/catalogue?new=1",
          image: img.tile("daintyNecklace"),
          imageAlt: "New arrival gold necklace",
        },
        {
          id: "pt_2",
          title: "Catalogue",
          subtitle: "Download Our Latest Catalogue",
          ctaLabel: "View Catalogue",
          ctaHref: "/catalogue",
          image: img.tile("goldEarrings"),
          imageAlt: "Mahika Jewellery catalogue",
        },
        {
          id: "pt_3",
          title: "Wedding Collection",
          subtitle: "Timeless Jewellery for Your Special Day",
          ctaLabel: "Explore Now",
          ctaHref: "/collections/wedding-collection",
          image: img.tile("layeredNecklace"),
          imageAlt: "Bridal kundan necklace",
        },
      ],
    },
    ...audit,
  },
  {
    id: "sec_testimonials",
    type: "testimonials",
    name: "Testimonials",
    order: 7,
    visible: true,
    config: {
      title: "What Our Customers Say",
      eyebrow: "Testimonials",
      items: [
        {
          id: "tm_1",
          name: "Ananya Iyer",
          location: "Bengaluru",
          rating: 5,
          quote:
            "The emerald set I ordered for my sister's wedding was even better in person. The stones have real depth and the packaging felt like a gift in itself.",
        },
        {
          id: "tm_2",
          name: "Divya Rao",
          location: "Pune",
          rating: 5,
          quote:
            "I wear the classic mangalsutra every single day and the plating still looks new after four months. Genuinely everyday jewellery.",
        },
        {
          id: "tm_3",
          name: "Meera Nair",
          location: "Kochi",
          rating: 5,
          quote:
            "Ordered my engagement set from Mahika. Delivery was quick, tracking was accurate, and the pieces were exactly as photographed.",
        },
      ],
    },
    ...audit,
  },
  {
    id: "sec_newsletter",
    type: "newsletter",
    name: "Newsletter",
    order: 8,
    visible: true,
    config: {
      title: "Join The Mahika List",
      body: "Early access to new collections, festive offers and styling notes. No noise.",
      ctaLabel: "Subscribe",
      placeholder: "Enter your email address",
    },
    ...audit,
  },
];
