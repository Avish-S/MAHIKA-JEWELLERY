"use client";

import { useStore } from "@/components/providers/store";
import { Badge, Rating } from "@/components/ui/primitives";
import { cn, discountPercent, formatINR } from "@/lib/utils";
import type { Product } from "@/types";
import { Check, Heart, Repeat2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";

/**
 * Luxury product card (Spec Doc 2A §Product Cards): multiple images, discount
 * badge, wishlist, quick add, ratings, stock indicator, compare.
 */
export function ProductCard({
  product,
  view = "grid",
  priority = false,
}: {
  product: Product;
  view?: "grid" | "list";
  priority?: boolean;
}) {
  const { addToCart, toggleWishlist, isWishlisted, toggleCompare, isCompared, ready } =
    useStore();
  const [added, setAdded] = React.useState(false);

  const discount = discountPercent(product.mrp, product.price);
  const outOfStock = product.stock <= 0;
  const lowStock = !outOfStock && product.stock <= product.lowStockThreshold;

  const primary = product.images[0];
  const secondary = product.images[1];

  function handleAdd() {
    if (outOfStock) return;
    addToCart(product.id, 1);
    setAdded(true);
  }

  // Reset the "Added" confirmation so the button returns to its default state.
  React.useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 1800);
    return () => clearTimeout(timer);
  }, [added]);

  const wishlisted = ready && isWishlisted(product.id);
  const compared = ready && isCompared(product.id);

  return (
    <article
      className={cn(
        "group relative flex overflow-hidden border border-line/70 bg-beige-50",
        "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "hover:-translate-y-1 hover:border-gold-500/40 hover:shadow-lift",
        view === "list" ? "flex-row" : "flex-col",
      )}
    >
      {/* Media */}
      <Link
        href={`/product/${product.slug}`}
        className={cn(
          "relative block shrink-0 overflow-hidden bg-beige-300",
          view === "list" ? "aspect-square w-40 sm:w-52" : "aspect-4/5 w-full",
        )}
        tabIndex={-1}
        aria-hidden
      >
        {primary && (
          <Image
            src={primary.url}
            alt=""
            fill
            sizes={view === "list" ? "208px" : "(max-width: 640px) 50vw, 25vw"}
            priority={priority}
            className={cn(
              "object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]",
              "group-hover:scale-105",
              secondary && "group-hover:opacity-0",
            )}
          />
        )}
        {/* Second image cross-fades on hover — the "elegant image zoom" the
            spec asks for, without a second network request until hover. */}
        {secondary && (
          <Image
            src={secondary.url}
            alt=""
            fill
            sizes={view === "list" ? "208px" : "(max-width: 640px) 50vw, 25vw"}
            loading="lazy"
            className="scale-105 object-cover opacity-0 transition-opacity duration-700 group-hover:opacity-100"
          />
        )}

        {/* Badges */}
        <div className="absolute left-2 top-2 flex flex-col gap-1">
          {discount > 0 && <Badge tone="danger">{discount}% Off</Badge>}
          {product.isNew && <Badge tone="gold">New</Badge>}
          {product.isBestSeller && <Badge tone="green">Bestseller</Badge>}
        </div>

        {outOfStock && (
          <div className="absolute inset-0 flex items-center justify-center bg-beige-50/75">
            <span className="border border-green-800 bg-beige-50 px-3 py-1.5 text-[9px] font-semibold uppercase tracking-luxe text-green-900">
              Out of Stock
            </span>
          </div>
        )}
      </Link>

      {/* Floating actions */}
      <div className="absolute right-2 top-2 z-10 flex flex-col gap-1.5">
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={
            wishlisted
              ? `Remove ${product.title} from wishlist`
              : `Add ${product.title} to wishlist`
          }
          aria-pressed={wishlisted}
          className={cn(
            "flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-all duration-300",
            "sm:opacity-0 sm:group-hover:opacity-100",
            wishlisted
              ? "border-gold-500 bg-gold-500 text-green-950 sm:opacity-100"
              : "border-line bg-beige-50/95 text-green-800 hover:border-gold-500 hover:text-gold-600",
          )}
        >
          <Heart
            className="h-3 w-3"
            strokeWidth={1.5}
            fill={wishlisted ? "currentColor" : "none"}
            aria-hidden
          />
        </button>

        <button
          type="button"
          onClick={() => toggleCompare(product.id)}
          aria-label={
            compared
              ? `Remove ${product.title} from compare`
              : `Add ${product.title} to compare`
          }
          aria-pressed={compared}
          className={cn(
            "flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border transition-all duration-300",
            "sm:opacity-0 sm:group-hover:opacity-100",
            compared
              ? "border-green-800 bg-green-800 text-beige-100 sm:opacity-100"
              : "border-line bg-beige-50/95 text-green-800 hover:border-green-700",
          )}
        >
          <Repeat2 className="h-3 w-3" strokeWidth={1.5} aria-hidden />
        </button>
      </div>

      {/* Body */}
      <div
        className={cn(
          "flex flex-1 flex-col gap-1.5 p-3",
          view === "list" && "justify-center gap-2 p-4",
        )}
      >
        <h3 className="text-sm leading-snug">
          <Link
            href={`/product/${product.slug}`}
            className="font-sans text-green-900 transition-colors hover:text-green-600 line-clamp-2"
          >
            {product.title}
          </Link>
        </h3>

        {view === "list" && product.description && (
          <p className="hidden max-w-xl text-xs leading-relaxed text-muted line-clamp-2 sm:block">
            {product.description}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="text-sm font-medium text-green-800">
            {formatINR(product.price)}
          </span>
          {discount > 0 && (
            <span className="text-[11px] text-muted line-through">
              {formatINR(product.mrp)}
            </span>
          )}
          <Rating value={product.ratingAvg} count={product.ratingCount} />
        </div>

        {lowStock && (
          <p className="text-[10px] text-[--color-warning]">
            Only {product.stock} left
          </p>
        )}

        <div
          className={cn(
            "mt-1 flex items-center gap-2",
            view === "list" && "mt-2",
          )}
        >
          <button
            type="button"
            onClick={handleAdd}
            disabled={outOfStock}
            className={cn(
              "flex-1 cursor-pointer rounded-[2px] px-3 py-2 text-[9px] font-semibold uppercase tracking-luxe",
              "transition-all duration-300 disabled:cursor-not-allowed disabled:opacity-45",
              view === "list" && "max-w-40",
              added
                ? "bg-gold-500 text-green-950"
                : "bg-green-800 text-beige-100 hover:bg-green-700",
            )}
          >
            {added ? (
              <span className="flex items-center justify-center gap-1.5">
                <Check className="h-3 w-3" aria-hidden />
                Added
              </span>
            ) : outOfStock ? (
              "Sold Out"
            ) : (
              "Add to Bag"
            )}
          </button>
        </div>
      </div>
    </article>
  );
}

export function ProductCardSkeleton({ view = "grid" }: { view?: "grid" | "list" }) {
  return (
    <div
      className={cn(
        "flex overflow-hidden border border-line/70 bg-beige-50",
        view === "list" ? "flex-row" : "flex-col",
      )}
    >
      <div
        className={cn(
          "skeleton shrink-0",
          view === "list" ? "aspect-square w-40 sm:w-52" : "aspect-4/5 w-full",
        )}
      />
      <div className="flex flex-1 flex-col gap-2 p-3">
        <div className="skeleton h-3.5 w-4/5 rounded-[2px]" />
        <div className="skeleton h-3 w-2/5 rounded-[2px]" />
        <div className="skeleton mt-2 h-8 w-full rounded-[2px]" />
      </div>
    </div>
  );
}
