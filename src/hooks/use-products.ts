"use client";

import type { Product } from "@/types";
import * as React from "react";

/** Hydrates a list of product ids held in client state into full products. */
export function useProducts(ids: string[], ready: boolean) {
  const [products, setProducts] = React.useState<Product[]>([]);
  const [loading, setLoading] = React.useState(true);

  const key = ids.join(",");

  // Fetching from the server is an external-system sync; the loading flag has to
  // flip before the request starts, which is necessarily inside the effect.
  /* eslint-disable react-hooks/set-state-in-effect -- external-system sync (server fetch) */
  React.useEffect(() => {
    if (!ready) return;

    if (ids.length === 0) {
      setProducts([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    (async () => {
      try {
        const res = await fetch("/api/products/by-ids", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ids }),
          signal: controller.signal,
        });
        const data = (await res.json()) as { products: Product[] };
        setProducts(data.products);
      } catch (error) {
        if ((error as Error).name !== "AbortError") setProducts([]);
      } finally {
        setLoading(false);
      }
    })();

    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, ready]);

  return { products, loading };
}

/* eslint-enable react-hooks/set-state-in-effect */
