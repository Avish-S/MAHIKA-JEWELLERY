"use client";

import { useStore } from "@/components/providers/store";
import { Button } from "@/components/ui/button";
import { Container, EmptyState, Skeleton } from "@/components/ui/primitives";
import { useCart } from "@/hooks/use-cart";
import { formatINR } from "@/lib/utils";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";
import { OrderSummary } from "./order-summary";

export function CartView() {
  const { setQuantity, removeFromCart } = useStore();
  const [coupon, setCoupon] = React.useState("");
  const { data, loading, empty } = useCart(coupon || undefined);

  if (empty) {
    return (
      <Container className="py-8">
        <EmptyState
          icon={ShoppingBag}
          title="Your bag is empty"
          description="Once you add a piece you love, it will appear here."
          action={
            <Button asChild>
              <Link href="/catalogue">Browse the catalogue</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  if (loading && !data) {
    return (
      <Container className="grid grid-cols-1 gap-6 py-8 lg:grid-cols-[1fr_360px]">
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
        <Skeleton className="h-80 w-full" />
      </Container>
    );
  }

  if (!data) return null;

  return (
    <Container className="grid grid-cols-1 items-start gap-6 py-8 lg:grid-cols-[1fr_360px]">
      <ul className="flex flex-col gap-3">
        {data.lines.map((line) => (
          <li
            key={`${line.productId}-${line.variantId ?? ""}`}
            className="flex gap-4 border border-line bg-beige-50 p-3 sm:p-4"
          >
            <Link
              href={`/product/${line.slug}`}
              className="relative h-28 w-24 shrink-0 overflow-hidden bg-beige-300 sm:h-32 sm:w-28"
            >
              {line.image && (
                <Image
                  src={line.image}
                  alt=""
                  fill
                  sizes="112px"
                  className="object-cover"
                />
              )}
            </Link>

            <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-sm">
                    <Link
                      href={`/product/${line.slug}`}
                      className="text-green-900 transition-colors hover:text-green-600"
                    >
                      {line.title}
                    </Link>
                  </h2>
                  <p className="mt-0.5 text-[10px] uppercase tracking-luxe text-muted">
                    SKU: {line.sku}
                  </p>
                  {line.quantity > line.stock && (
                    <p className="mt-1 text-[10px] text-[--color-danger]">
                      Only {line.stock} in stock — quantity reduced at checkout.
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => removeFromCart(line.productId, line.variantId)}
                  aria-label={`Remove ${line.title} from bag`}
                  className="shrink-0 cursor-pointer p-1 text-muted transition-colors hover:text-[--color-danger]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
                </button>
              </div>

              <div className="flex flex-wrap items-end justify-between gap-3">
                <div className="flex items-center border border-line bg-beige-100">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity(line.productId, line.quantity - 1, line.variantId)
                    }
                    aria-label="Decrease quantity"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center text-green-800 transition-colors hover:bg-beige-200"
                  >
                    <Minus className="h-3 w-3" aria-hidden />
                  </button>
                  <span className="w-8 text-center text-xs text-green-900">
                    {line.quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity(line.productId, line.quantity + 1, line.variantId)
                    }
                    disabled={line.quantity >= line.stock}
                    aria-label="Increase quantity"
                    className="flex h-8 w-8 cursor-pointer items-center justify-center text-green-800 transition-colors hover:bg-beige-200 disabled:opacity-35"
                  >
                    <Plus className="h-3 w-3" aria-hidden />
                  </button>
                </div>

                <div className="text-right">
                  <p className="text-sm font-medium text-green-800">
                    {formatINR(line.lineTotal)}
                  </p>
                  {line.quantity > 1 && (
                    <p className="text-[10px] text-muted">
                      {formatINR(line.unitPrice)} each
                    </p>
                  )}
                </div>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <div className="lg:sticky lg:top-40">
        <OrderSummary
          totals={data.totals}
          couponInput={coupon}
          onCoupon={setCoupon}
          couponError={data.couponError}
          freeShippingThreshold={data.freeShippingThreshold}
        >
          <Button asChild size="lg" className="w-full">
            <Link href="/checkout">Proceed to Checkout</Link>
          </Button>
          <Link
            href="/catalogue"
            className="text-center text-[10px] uppercase tracking-luxe text-muted transition-colors hover:text-green-700"
          >
            Continue shopping
          </Link>
        </OrderSummary>
      </div>
    </Container>
  );
}
