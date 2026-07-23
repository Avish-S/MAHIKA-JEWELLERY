"use client";

import { useStore } from "@/components/providers/store";
import type { CartTotals } from "@/types";
import * as React from "react";

export interface ResolvedLine {
  productId: string;
  variantId?: string;
  title: string;
  slug: string;
  image: string;
  sku: string;
  unitPrice: number;
  mrp: number;
  lineTotal: number;
  quantity: number;
  stock: number;
  gstRate: number;
}

interface CartResponse {
  lines: ResolvedLine[];
  totals: CartTotals;
  removed: string[];
  couponError: string | null;
  freeShippingThreshold: number;
}

/**
 * Resolves the client cart against the server on every change.
 *
 * Prices, GST and coupon validity are always the server's answer — the local
 * store only ever holds ids and quantities.
 */
export function useCart(couponCode?: string) {
  const { cart, ready, removeFromCart } = useStore();
  const [data, setData] = React.useState<CartResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  const key = JSON.stringify(cart);

  // Fetching from the server is an external-system sync; the loading flag has to
  // flip before the request starts, which is necessarily inside the effect.
  /* eslint-disable react-hooks/set-state-in-effect -- external-system sync (server fetch) */
  React.useEffect(() => {
    if (!ready) return;

    if (cart.length === 0) {
      setData(null);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    (async () => {
      try {
        const res = await fetch("/api/cart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ lines: cart, couponCode: couponCode ?? null }),
          signal: controller.signal,
        });
        const json = (await res.json()) as CartResponse;
        setData(json);

        // Prune anything the server says no longer exists, so the badge count
        // and the cart page can't disagree.
        for (const id of json.removed) removeFromCart(id);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setData(null);
      } finally {
        setLoading(false);
      }
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready, couponCode]);

  return { data, loading, empty: ready && cart.length === 0 };
}

/* eslint-enable react-hooks/set-state-in-effect */
