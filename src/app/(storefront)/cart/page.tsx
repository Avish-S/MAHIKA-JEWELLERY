import { CartView } from "@/components/cart/cart-view";
import { PageHeader } from "@/components/layout/page-header";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your Bag",
  robots: { index: false, follow: false },
};

export default function CartPage() {
  return (
    <>
      <PageHeader title="Your Bag" crumbs={[{ href: "/cart", label: "Bag" }]} />
      <CartView />
    </>
  );
}
