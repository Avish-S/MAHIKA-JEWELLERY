import { OrderTimeline } from "@/components/order/order-timeline";
import { ReturnRequest } from "@/components/order/return-request";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/utils";
import { getSettings } from "@/services/cms";
import { db } from "@/services/db";
import { emailConfigured } from "@/services/notify";
import { getOrder } from "@/services/orders";
import type { ReturnRequest as ReturnRequestType } from "@/types";
import { CheckCircle2, Package, Truck } from "lucide-react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata: Metadata = {
  title: "Order Confirmed",
  robots: { index: false, follow: false },
};

export default async function OrderConfirmationPage({
  params,
}: PageProps<"/order/[id]">) {
  const { id } = await params;
  const [order, settings, returns] = await Promise.all([
    getOrder(id),
    getSettings(),
    db.list<ReturnRequestType>("returns"),
  ]);

  if (!order) notFound();

  const existingReturn = returns.find(
    (r) => r.orderId === order.id && r.status !== "rejected",
  );

  return (
    <Container className="py-10">
      <div className="mx-auto max-w-3xl">
        {/* Confirmation */}
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-green-600/10">
            <CheckCircle2 className="h-7 w-7 text-green-600" strokeWidth={1.5} aria-hidden />
          </span>
          <h1 className="text-3xl text-green-900">Thank you for your order</h1>
          <span className="h-px w-16 rule-gold" aria-hidden />
          <p className="text-sm text-muted">
            {emailConfigured ? (
              <>
                We&apos;ve emailed a confirmation to{" "}
                <span className="text-green-900">{order.email}</span>.
              </>
            ) : (
              <>
                Your order is confirmed against{" "}
                <span className="text-green-900">{order.email}</span>. You can
                track it any time from your account.
              </>
            )}
          </p>
          <p className="font-mono text-xs text-green-800">{order.orderNumber}</p>
        </div>

        {/* Tracking */}
        <section className="mt-10 border border-line bg-beige-50 p-5">
          <h2 className="mb-5 text-lg text-green-900">Track your order</h2>
          <OrderTimeline order={order} />

          {order.shipments.some((s) => s.awb) && (
            <div className="mt-5 flex flex-col gap-3 border-t border-line pt-4">
              {order.shipments.length > 1 && (
                <p className="text-[10px] uppercase tracking-luxe text-muted">
                  This order ships in {order.shipments.length} parcels
                </p>
              )}
              {order.shipments
                .filter((s) => s.awb)
                .map((s) => (
                  <div key={s.id} className="flex flex-wrap items-center gap-3">
                    <Truck className="h-3.5 w-3.5 text-green-700" aria-hidden />
                    <span className="text-[11px] text-ink-soft">
                      {order.shipments.length > 1 && (
                        <span className="text-muted">{s.warehouseName} · </span>
                      )}
                      {s.courier} · AWB{" "}
                      <span className="font-mono text-green-900">{s.awb}</span>
                    </span>
                    {s.trackingUrl && (
                      <Button asChild size="sm" variant="outline">
                        <a href={s.trackingUrl} target="_blank" rel="noreferrer noopener">
                          Track
                        </a>
                      </Button>
                    )}
                  </div>
                ))}
            </div>
          )}
        </section>

        {/* Items */}
        <section className="mt-5 border border-line bg-beige-50 p-5">
          <h2 className="mb-4 text-lg text-green-900">Order details</h2>

          <ul className="flex flex-col gap-3">
            {order.items.map((item) => (
              <li key={`${item.productId}-${item.variantId ?? ""}`} className="flex items-center gap-3">
                <span className="relative h-16 w-14 shrink-0 overflow-hidden bg-beige-300">
                  {item.image && (
                    <Image src={item.image} alt="" fill sizes="56px" className="object-cover" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs text-green-900">
                    {item.title}
                  </span>
                  <span className="block text-[10px] text-muted">
                    {item.sku} · Qty {item.quantity}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-green-800">
                  {formatINR(item.price * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 flex flex-col gap-2 border-t border-line pt-4 text-xs">
            <Row label="Subtotal" value={formatINR(order.totals.subtotal)} />
            {order.totals.discount > 0 && (
              <Row
                label={`Discount${order.totals.couponCode ? ` (${order.totals.couponCode})` : ""}`}
                value={`− ${formatINR(order.totals.discount)}`}
              />
            )}
            <Row label="GST" value={formatINR(order.totals.gst)} />
            <Row
              label="Shipping"
              value={order.totals.shipping === 0 ? "Free" : formatINR(order.totals.shipping)}
            />
            <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
              <dt className="text-sm font-medium text-green-900">Total paid</dt>
              <dd className="text-lg font-medium text-green-800">
                {formatINR(order.totals.total)}
              </dd>
            </div>
          </dl>
        </section>

        {/* Address */}
        <section className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div className="border border-line bg-beige-50 p-5">
            <h2 className="mb-2 text-sm font-medium text-green-900">Shipping to</h2>
            <address className="text-[11px] not-italic leading-relaxed text-ink-soft">
              {order.address.fullName}
              <br />
              {order.address.line1}
              {order.address.line2 && (
                <>
                  <br />
                  {order.address.line2}
                </>
              )}
              <br />
              {order.address.city}, {order.address.state} {order.address.pincode}
              <br />
              {order.address.phone}
            </address>
          </div>

          <div className="border border-line bg-beige-50 p-5">
            <h2 className="mb-2 text-sm font-medium text-green-900">Delivery & returns</h2>
            <p className="flex items-start gap-2 text-[11px] leading-relaxed text-ink-soft">
              <Package className="mt-px h-3 w-3 shrink-0 text-green-700" aria-hidden />
              Placed {formatDate(order.createdAt)}. You have{" "}
              {settings.returns.windowDays} days from delivery to request a return.
            </p>
          </div>
        </section>

        {/* The return option only appears once it's actually actionable. */}
        {(order.status === "delivered" || existingReturn) && (
          <section className="mt-5">
            <ReturnRequest
              orderId={order.id}
              windowDays={settings.returns.windowDays}
              existingStatus={existingReturn?.status}
            />
          </section>
        )}

        <div className="mt-8 flex justify-center gap-3">
          <Button asChild variant="outline">
            <Link href="/catalogue">Continue shopping</Link>
          </Button>
          <Button asChild>
            <Link href="/account/orders">View all orders</Link>
          </Button>
        </div>
      </div>
    </Container>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink-soft">{label}</dt>
      <dd className="text-green-900">{value}</dd>
    </div>
  );
}
