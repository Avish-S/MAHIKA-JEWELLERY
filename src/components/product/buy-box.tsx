"use client";

import { useStore } from "@/components/providers/store";
import { Button } from "@/components/ui/button";
import { cn, formatINR } from "@/lib/utils";
import { stockFor, unitPriceFor } from "@/lib/pricing";
import type { Product } from "@/types";
import { Check, Heart, Minus, Plus, Repeat2 } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

/** Variant picker, quantity stepper and the add-to-bag actions. */
export function BuyBox({ product }: { product: Product }) {
  const router = useRouter();
  const { addToCart, toggleWishlist, isWishlisted, toggleCompare, isCompared, ready } =
    useStore();

  // Group variants by their axis name ("Size", "Length") so a product can have
  // more than one dimension without the UI assuming a single row of chips.
  const groups = React.useMemo(() => {
    const map = new Map<string, typeof product.variants>();
    for (const v of product.variants) {
      map.set(v.name, [...(map.get(v.name) ?? []), v]);
    }
    return [...map.entries()];
  }, [product]);

  const [variantId, setVariantId] = React.useState<string | undefined>(
    product.variants[0]?.id,
  );
  const [quantity, setQuantity] = React.useState(1);
  const [added, setAdded] = React.useState(false);

  const price = unitPriceFor(product, variantId);
  const stock = stockFor(product, variantId);
  const outOfStock = stock <= 0;
  const lowStock = !outOfStock && stock <= product.lowStockThreshold;

  // Never let the stepper exceed what we can actually ship. Switching to a
  // lower-stock variant re-clamps during render, so the user never sees an
  // impossible quantity even for a frame.
  const [lastStock, setLastStock] = React.useState(stock);
  if (stock !== lastStock) {
    setLastStock(stock);
    setQuantity((q) => Math.min(Math.max(1, q), Math.max(1, stock)));
  }

  React.useEffect(() => {
    if (!added) return;
    const timer = setTimeout(() => setAdded(false), 2000);
    return () => clearTimeout(timer);
  }, [added]);

  function add() {
    if (outOfStock) return;
    addToCart(product.id, quantity, variantId);
    setAdded(true);
  }

  function buyNow() {
    if (outOfStock) return;
    addToCart(product.id, quantity, variantId);
    router.push("/checkout");
  }

  const wishlisted = ready && isWishlisted(product.id);
  const compared = ready && isCompared(product.id);

  return (
    <div className="flex flex-col gap-5">
      {/* Variants */}
      {groups.map(([name, variants]) => (
        <div key={name} className="flex flex-col gap-2">
          <span className="text-[10px] font-medium uppercase tracking-luxe text-green-900">
            {name}
          </span>
          <div className="flex flex-wrap gap-2">
            {variants.map((variant) => {
              const active = variant.id === variantId;
              const sold = variant.stock <= 0;
              return (
                <button
                  key={variant.id}
                  type="button"
                  disabled={sold}
                  onClick={() => setVariantId(variant.id)}
                  aria-pressed={active}
                  className={cn(
                    "cursor-pointer rounded-[2px] border px-3.5 py-2 text-[11px] transition-all duration-200",
                    "disabled:cursor-not-allowed disabled:line-through disabled:opacity-40",
                    active
                      ? "border-green-800 bg-green-800 text-beige-100"
                      : "border-line bg-beige-50 text-green-900 hover:border-green-700",
                  )}
                >
                  {variant.value}
                </button>
              );
            })}
          </div>
        </div>
      ))}

      {/* Quantity */}
      <div className="flex flex-col gap-2">
        <span className="text-[10px] font-medium uppercase tracking-luxe text-green-900">
          Quantity
        </span>
        <div className="flex items-center gap-3">
          <div className="flex items-center border border-line bg-beige-50">
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
              className="flex h-9 w-9 cursor-pointer items-center justify-center text-green-800 transition-colors hover:bg-beige-200 disabled:opacity-35"
            >
              <Minus className="h-3 w-3" aria-hidden />
            </button>
            <span
              className="w-10 text-center text-sm text-green-900"
              aria-live="polite"
            >
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
              disabled={quantity >= stock}
              aria-label="Increase quantity"
              className="flex h-9 w-9 cursor-pointer items-center justify-center text-green-800 transition-colors hover:bg-beige-200 disabled:opacity-35"
            >
              <Plus className="h-3 w-3" aria-hidden />
            </button>
          </div>

          {lowStock && (
            <span className="text-[11px] text-[--color-warning]">
              Only {stock} left in stock
            </span>
          )}
          {outOfStock && (
            <span className="text-[11px] text-[--color-danger]">Out of stock</span>
          )}
        </div>
      </div>

      <p className="text-2xl font-medium text-green-800">
        {formatINR(price * quantity)}
        {quantity > 1 && (
          <span className="ml-2 text-xs text-muted">
            ({formatINR(price)} each)
          </span>
        )}
      </p>

      {/* Actions */}
      <div className="flex flex-col gap-2.5">
        <div className="flex gap-2.5">
          <Button
            onClick={add}
            disabled={outOfStock}
            size="lg"
            variant={added ? "gold" : "primary"}
            className="flex-1"
          >
            {added ? (
              <>
                <Check className="h-3.5 w-3.5" aria-hidden />
                Added to Bag
              </>
            ) : (
              "Add to Bag"
            )}
          </Button>

          <button
            type="button"
            onClick={() => toggleWishlist(product.id)}
            aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
            aria-pressed={wishlisted}
            className={cn(
              "flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-all duration-300",
              wishlisted
                ? "border-gold-500 bg-gold-500 text-green-950"
                : "border-green-800 text-green-800 hover:bg-green-800 hover:text-beige-100",
            )}
          >
            <Heart
              className="h-4 w-4"
              strokeWidth={1.5}
              fill={wishlisted ? "currentColor" : "none"}
              aria-hidden
            />
          </button>

          <button
            type="button"
            onClick={() => toggleCompare(product.id)}
            aria-label={compared ? "Remove from compare" : "Add to compare"}
            aria-pressed={compared}
            className={cn(
              "flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-[2px] border transition-all duration-300",
              compared
                ? "border-green-800 bg-green-800 text-beige-100"
                : "border-green-800 text-green-800 hover:bg-green-800 hover:text-beige-100",
            )}
          >
            <Repeat2 className="h-4 w-4" strokeWidth={1.5} aria-hidden />
          </button>
        </div>

        <Button onClick={buyNow} disabled={outOfStock} size="lg" variant="outline">
          Buy It Now
        </Button>
      </div>
    </div>
  );
}
