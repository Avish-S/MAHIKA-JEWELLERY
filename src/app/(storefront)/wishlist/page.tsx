"use client";

import { useStore } from "@/components/providers/store";
import { PageHeader } from "@/components/layout/page-header";
import { ProductCard, ProductCardSkeleton } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { Container, EmptyState } from "@/components/ui/primitives";
import { useProducts } from "@/hooks/use-products";
import { Heart } from "lucide-react";
import Link from "next/link";

export default function WishlistPage() {
  const { wishlist, ready } = useStore();
  const { products, loading } = useProducts(wishlist, ready);

  return (
    <>
      <PageHeader
        title="Wishlist"
        subtitle="The pieces you've saved for later."
        crumbs={[{ href: "/wishlist", label: "Wishlist" }]}
      />

      <Container className="py-10">
        {!ready || loading ? (
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <li key={i}>
                <ProductCardSkeleton />
              </li>
            ))}
          </ul>
        ) : products.length === 0 ? (
          <EmptyState
            icon={Heart}
            title="Your wishlist is empty"
            description="Tap the heart on any piece to save it here."
            action={
              <Button asChild>
                <Link href="/catalogue">Browse the catalogue</Link>
              </Button>
            }
          />
        ) : (
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {products.map((product) => (
              <li key={product.id}>
                <ProductCard product={product} />
              </li>
            ))}
          </ul>
        )}
      </Container>
    </>
  );
}
