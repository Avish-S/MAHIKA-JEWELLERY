import { CheckoutView } from "@/components/checkout/checkout-view";
import { PageHeader } from "@/components/layout/page-header";
import { getSettings } from "@/services/cms";
import { paymentProvider } from "@/services/payments";
import { getCurrentUser } from "@/services/auth";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false, follow: false },
};

export default async function CheckoutPage() {
  const settings = await getSettings();

  // Catalogue-only mode — there is nothing to check out.
  if (!settings.paymentsEnabled) redirect("/cart");

  const user = await getCurrentUser();

  return (
    <>
      <PageHeader title="Checkout" crumbs={[{ href: "/checkout", label: "Checkout" }]} />
      <CheckoutView
        provider={paymentProvider}
        user={
          user
            ? {
                name: user.name,
                email: user.email,
                phone: user.phone ?? "",
                addresses: user.addresses,
              }
            : null
        }
      />
    </>
  );
}
