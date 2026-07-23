import { SignOutButton } from "@/components/auth/sign-out-button";
import { PageHeader } from "@/components/layout/page-header";
import { OrderTimeline } from "@/components/order/order-timeline";
import { Button } from "@/components/ui/button";
import { Badge, Container, EmptyState } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/utils";
import { getCurrentUser } from "@/services/auth";
import { getOrdersForUser } from "@/services/orders";
import { Package } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "My Account",
  robots: { index: false, follow: false },
};

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  const orders = await getOrdersForUser(user.id);

  return (
    <>
      <PageHeader
        title="My Account"
        subtitle={`Signed in as ${user.email}`}
        crumbs={[{ href: "/account", label: "Account" }]}
      />

      <Container className="py-10">
        <div className="mx-auto max-w-4xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl text-green-900">{user.name}</h2>
              <p className="text-[11px] text-muted">{user.email}</p>
            </div>
            <div className="flex gap-2">
              {(user.role === "admin" || user.role === "staff") && (
                <Button asChild size="sm" variant="outline">
                  <Link href="/admin">Admin console</Link>
                </Button>
              )}
              <SignOutButton
                withIcon={false}
                className="inline-flex h-10 items-center rounded-[2px] border border-transparent px-5 text-[11px] font-medium uppercase tracking-luxe text-green-800 transition-colors hover:bg-green-800/8"
              >
                Sign out
              </SignOutButton>
            </div>
          </div>

          <h3 className="mb-3 text-[11px] font-semibold uppercase tracking-luxe text-muted">
            Your orders
          </h3>

          {orders.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No orders yet"
              description="When you place an order it will appear here with live tracking."
              action={
                <Button asChild>
                  <Link href="/catalogue">Start shopping</Link>
                </Button>
              }
            />
          ) : (
            <ul className="flex flex-col gap-4">
              {orders.map((order) => (
                <li key={order.id} className="border border-line bg-beige-50 p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <Link
                        href={`/order/${order.id}`}
                        className="font-mono text-xs text-green-900 transition-colors hover:text-green-600"
                      >
                        {order.orderNumber}
                      </Link>
                      <p className="text-[10px] text-muted">
                        {formatDate(order.createdAt)} ·{" "}
                        {order.items.reduce((s, i) => s + i.quantity, 0)} item(s) ·{" "}
                        {formatINR(order.totals.total)}
                      </p>
                    </div>
                    <Badge
                      tone={
                        order.status === "delivered"
                          ? "green"
                          : order.status === "cancelled"
                            ? "danger"
                            : "gold"
                      }
                    >
                      {order.status.replace(/_/g, " ")}
                    </Badge>
                  </div>

                  <OrderTimeline order={order} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </Container>
    </>
  );
}
