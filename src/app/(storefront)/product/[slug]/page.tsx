import { Gallery } from "@/components/product/gallery";
import { BuyBox } from "@/components/product/buy-box";
import { ProductCard } from "@/components/product/product-card";
import { Reviews } from "@/components/product/reviews";
import { Badge, Container, Rating, SectionHeading } from "@/components/ui/primitives";
import { deliveryEstimate, gstBreakdown } from "@/lib/pricing";
import { cn, discountPercent, formatINR } from "@/lib/utils";
import { getSettings } from "@/services/cms";
import {
  getFrequentlyBoughtTogether,
  getProductBySlug,
  getRelatedProducts,
  getReviewsForProduct,
} from "@/services/catalog";
import { db } from "@/services/db";
import type { Category, Product } from "@/types";
import { ChevronRight, RotateCcw, Shield, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

export async function generateMetadata({
  params,
}: PageProps<"/product/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };

  return {
    title: product.seo?.title ?? product.title,
    description: product.seo?.description ?? product.description.slice(0, 155),
    openGraph: {
      title: product.title,
      description: product.seo?.description ?? product.description.slice(0, 155),
      images: product.images[0] ? [{ url: product.images[0].url }] : undefined,
    },
  };
}

export default async function ProductPage({
  params,
}: PageProps<"/product/[slug]">) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product || product.status === "archived") notFound();

  const [settings, related, fbt, reviews, category] = await Promise.all([
    getSettings(),
    getRelatedProducts(product, 4),
    getFrequentlyBoughtTogether(product, 2),
    getReviewsForProduct(product.id),
    db.get<Category>("categories", product.categoryId),
  ]);

  const discount = discountPercent(product.mrp, product.price);
  const { net, tax } = gstBreakdown(
    product.price,
    product.gstRate,
    settings.tax.pricesIncludeGst,
  );
  const eta = deliveryEstimate(settings);

  // Product structured data so the listing can win a rich result (Addendum §SEO).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    sku: product.sku,
    image: product.images.map((i) => i.url),
    brand: { "@type": "Brand", name: settings.brand.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (product.price / 100).toFixed(2),
      availability:
        product.stock > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
    ...(product.ratingCount > 0 && {
      aggregateRating: {
        "@type": "AggregateRating",
        ratingValue: product.ratingAvg,
        reviewCount: product.ratingCount,
      },
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <Container className="py-6">
        <Breadcrumbs product={product} category={category} />

        <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">
          <Gallery
            images={product.images}
            videos={product.videos}
            title={product.title}
          />

          <div className="flex flex-col gap-5">
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap items-center gap-2">
                {discount > 0 && <Badge tone="danger">{discount}% Off</Badge>}
                {product.isNew && <Badge tone="gold">New</Badge>}
                {product.isBestSeller && <Badge tone="green">Bestseller</Badge>}
              </div>

              <h1 className="text-3xl leading-tight text-green-900 sm:text-4xl">
                {product.title}
              </h1>

              <div className="flex flex-wrap items-center gap-3">
                <Rating value={product.ratingAvg} count={product.ratingCount} size={13} />
                <span className="text-[10px] uppercase tracking-luxe text-muted">
                  SKU: {product.sku}
                </span>
              </div>
            </div>

            {/* Price + GST breakdown */}
            <div className="border-y border-line py-4">
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="text-3xl font-medium text-green-800">
                  {formatINR(product.price)}
                </span>
                {discount > 0 && (
                  <>
                    <span className="text-base text-muted line-through">
                      {formatINR(product.mrp)}
                    </span>
                    <span className="text-xs font-medium text-[--color-danger]">
                      Save {formatINR(product.mrp - product.price)}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-muted">
                {settings.tax.pricesIncludeGst ? "Inclusive" : "Exclusive"} of all
                taxes · {formatINR(net)} + {formatINR(tax)} GST ({product.gstRate}%)
              </p>
            </div>

            <BuyBox product={product} />

            {/* Delivery & policies */}
            <ul className="flex flex-col gap-2.5 border-t border-line pt-4">
              <li className="flex items-center gap-2.5 text-[11px] text-ink-soft">
                <Truck className="h-3.5 w-3.5 shrink-0 text-green-700" strokeWidth={1.5} aria-hidden />
                Estimated delivery{" "}
                <strong className="font-medium text-green-900">
                  {eta.from} – {eta.to}
                </strong>
              </li>
              <li className="flex items-center gap-2.5 text-[11px] text-ink-soft">
                <RotateCcw className="h-3.5 w-3.5 shrink-0 text-green-700" strokeWidth={1.5} aria-hidden />
                {settings.returns.windowDays}-day easy returns & exchange
              </li>
              <li className="flex items-center gap-2.5 text-[11px] text-ink-soft">
                <Shield className="h-3.5 w-3.5 shrink-0 text-green-700" strokeWidth={1.5} aria-hidden />
                Certified & hallmarked · secure payments
              </li>
            </ul>
          </div>
        </div>

        {/* Description & specs */}
        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-2">
          <section>
            <h2 className="text-2xl text-green-900">Description</h2>
            <span className="my-3 flex h-px w-14 rule-gold" aria-hidden />
            <p className="text-sm leading-relaxed text-ink-soft">
              {product.description}
            </p>
          </section>

          <section>
            <h2 className="text-2xl text-green-900">Specifications</h2>
            <span className="my-3 flex h-px w-14 rule-gold" aria-hidden />
            <dl className="divide-y divide-line border-y border-line text-xs">
              <Spec label="Category" value={category?.name} />
              <Spec label="SKU" value={product.sku} />
              {product.weightGrams && (
                <Spec label="Weight" value={`${product.weightGrams} g`} />
              )}
              {product.dimensions &&
                (product.dimensions.lengthCm ||
                  product.dimensions.widthCm ||
                  product.dimensions.heightCm) && (
                  <Spec
                    label="Dimensions"
                    value={`${product.dimensions.lengthCm} × ${product.dimensions.widthCm} × ${product.dimensions.heightCm} cm`}
                  />
                )}
              {Object.entries(product.attributes).map(([key, values]) => (
                <Spec
                  key={key}
                  label={key}
                  value={values
                    .map((v) => v.replace(/-/g, " "))
                    .join(", ")}
                  capitalize
                />
              ))}
              <Spec
                label="Availability"
                value={product.stock > 0 ? `In stock (${product.stock})` : "Out of stock"}
              />
            </dl>
          </section>
        </div>

        {/* Frequently bought together */}
        {fbt.length > 0 && (
          <section className="mt-14">
            <h2 className="text-2xl text-green-900">Frequently Bought Together</h2>
            <span className="my-3 flex h-px w-14 rule-gold" aria-hidden />
            <ul className="mt-5 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {fbt.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </section>
        )}

        <Reviews
          productId={product.id}
          reviews={reviews}
          ratingAvg={product.ratingAvg}
          ratingCount={product.ratingCount}
        />
      </Container>

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-8 bg-beige-100 py-14">
          <Container>
            <SectionHeading eyebrow="You may also like" title="Related Products" />
            <ul className="mt-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.id}>
                  <ProductCard product={p} />
                </li>
              ))}
            </ul>
          </Container>
        </section>
      )}
    </>
  );
}

function Spec({
  label,
  value,
  capitalize,
}: {
  label: string;
  value?: string;
  capitalize?: boolean;
}) {
  if (!value) return null;
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="uppercase tracking-luxe text-muted">{label}</dt>
      <dd className={cn("text-right text-green-900", capitalize && "capitalize")}>
        {value}
      </dd>
    </div>
  );
}

function Breadcrumbs({
  product,
  category,
}: {
  product: Product;
  category: Category | null;
}) {
  const crumbs = [
    { href: "/", label: "Home" },
    { href: "/catalogue", label: "Catalogue" },
    ...(category
      ? [{ href: `/category/${category.slug}`, label: category.name }]
      : []),
  ];

  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-1 text-[10px] uppercase tracking-luxe text-muted">
        {crumbs.map((crumb) => (
          <li key={crumb.href} className="flex items-center gap-1">
            <Link href={crumb.href} className="transition-colors hover:text-green-700">
              {crumb.label}
            </Link>
            <ChevronRight className="h-3 w-3 opacity-50" aria-hidden />
          </li>
        ))}
        <li aria-current="page" className="text-green-800">
          {product.title}
        </li>
      </ol>
    </nav>
  );
}
