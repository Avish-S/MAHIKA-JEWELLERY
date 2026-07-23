import { addOrderNoteAction, updateOrderStatusAction } from "@/app/actions/admin";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { OrderTimeline } from "@/components/order/order-timeline";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/utils";
import { getOrder } from "@/services/orders";
import type { OrderStatus } from "@/types";
import { ExternalLink } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata = { title: "Order" };

const STATUSES: OrderStatus[] = [
  "confirmed",
  "packed",
  "shipped",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "returned",
];

export default async function AdminOrderPage({
  params,
}: PageProps<"/admin/orders/[id]">) {
  const { id } = await params;
  const order = await getOrder(id);

  if (!order) notFound();

  return (
    <>
      <AdminHeader
        title={order.orderNumber}
        description={`Placed ${formatDate(order.createdAt)} · ${order.email}`}
        actions={
          <Button asChild size="sm" variant="ghost">
            <Link href="/admin/orders">Back</Link>
          </Button>
        }
      />

      <AdminBody className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_320px]">
        <div className="flex flex-col gap-4">
          <Panel title="Status timeline">
            <OrderTimeline order={order} />
          </Panel>

          <Panel title="Items">
            <ul className="flex flex-col gap-3">
              {order.items.map((item) => (
                <li
                  key={`${item.productId}-${item.variantId ?? ""}`}
                  className="flex items-center gap-3"
                >
                  <span className="relative h-12 w-11 shrink-0 overflow-hidden bg-beige-300">
                    {item.image && (
                      <Image src={item.image} alt="" fill sizes="44px" className="object-cover" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <Link
                      href={`/admin/products/${item.productId}`}
                      className="block truncate text-[11px] text-green-900 transition-colors hover:text-green-600"
                    >
                      {item.title}
                    </Link>
                    <span className="block text-[10px] text-muted">
                      {item.sku} · Qty {item.quantity} · GST {item.gstRate}%
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] text-green-800">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <dl className="mt-4 flex flex-col gap-1.5 border-t border-line pt-3 text-[11px]">
              <Row label="Subtotal" value={formatINR(order.totals.subtotal)} />
              {order.totals.discount > 0 && (
                <Row
                  label={`Discount${order.totals.couponCode ? ` (${order.totals.couponCode})` : ""}`}
                  value={`− ${formatINR(order.totals.discount)}`}
                />
              )}
              <Row label="Taxable" value={formatINR(order.totals.taxable)} />
              <Row label="GST" value={formatINR(order.totals.gst)} />
              <Row label="Shipping" value={formatINR(order.totals.shipping)} />
              <div className="mt-1 flex justify-between border-t border-line pt-2">
                <dt className="font-medium text-green-900">Total</dt>
                <dd className="font-medium text-green-800">
                  {formatINR(order.totals.total)}
                </dd>
              </div>
            </dl>
          </Panel>

          <Panel title="Internal notes" description="Not visible to the customer.">
            <form action={addOrderNoteAction} className="flex flex-col gap-2">
              <input type="hidden" name="id" value={order.id} />
              <Textarea
                name="notes"
                defaultValue={order.notes}
                className="min-h-20"
                placeholder="Anything the team should know about this order"
              />
              <Button type="submit" size="sm" variant="outline" className="self-end">
                Save Note
              </Button>
            </form>
          </Panel>
        </div>

        <div className="flex flex-col gap-4">
          <Panel title="Update status">
            <form action={updateOrderStatusAction} className="flex flex-col gap-2.5">
              <input type="hidden" name="id" value={order.id} />
              <Select name="status" defaultValue={order.status} aria-label="Order status">
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s.replace(/_/g, " ")}
                  </option>
                ))}
              </Select>
              <Textarea
                name="note"
                placeholder="Optional note for the timeline"
                className="min-h-14"
              />
              <Button type="submit" size="sm">
                Update Status
              </Button>
            </form>
          </Panel>

          <Panel title="Payment">
            <dl className="flex flex-col gap-1.5 text-[10px]">
              <Row
                label="Status"
                value=""
                node={
                  <Badge
                    tone={
                      order.payment.status === "paid"
                        ? "green"
                        : order.payment.status === "failed"
                          ? "danger"
                          : "outline"
                    }
                  >
                    {order.payment.status}
                  </Badge>
                }
              />
              <Row label="Provider" value={order.payment.provider} />
              {order.payment.razorpayPaymentId && (
                <Row label="Payment ID" value={order.payment.razorpayPaymentId} mono />
              )}
              {order.payment.verifiedAt && (
                <Row label="Verified" value={formatDate(order.payment.verifiedAt)} />
              )}
            </dl>
          </Panel>

          {order.shipments.map((shipment, i) => (
            <Panel
              key={shipment.id}
              title={
                order.shipments.length > 1
                  ? `Shipment ${i + 1} of ${order.shipments.length}`
                  : "Shipment"
              }
              description={`From ${shipment.warehouseName}`}
            >
              <dl className="flex flex-col gap-1.5 text-[10px]">
                <Row label="Pickup" value={shipment.pickupNickname} />
                <Row label="Items" value={`${shipment.items.reduce((s, x) => s + x.quantity, 0)}`} />
                <Row label="Courier" value={shipment.courier ?? "—"} />
                {shipment.awb && <Row label="AWB" value={shipment.awb} mono />}
                {shipment.estimatedDelivery && (
                  <Row label="ETA" value={formatDate(shipment.estimatedDelivery)} />
                )}
              </dl>
              {shipment.trackingUrl && (
                <Button asChild size="sm" variant="outline" className="mt-3 w-full">
                  <a href={shipment.trackingUrl} target="_blank" rel="noreferrer noopener">
                    <ExternalLink className="h-3 w-3" aria-hidden />
                    Track
                  </a>
                </Button>
              )}
            </Panel>
          ))}

          <Panel title="Customer">
            <address className="text-[11px] not-italic leading-relaxed text-ink-soft">
              <strong className="font-medium text-green-900">
                {order.address.fullName}
              </strong>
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
              <a
                href={`tel:${order.address.phone}`}
                className="transition-colors hover:text-green-700"
              >
                {order.address.phone}
              </a>
              <br />
              <a
                href={`mailto:${order.email}`}
                className="transition-colors hover:text-green-700"
              >
                {order.email}
              </a>
            </address>
          </Panel>
        </div>
      </AdminBody>
    </>
  );
}

function Row({
  label,
  value,
  mono,
  node,
}: {
  label: string;
  value: string;
  mono?: boolean;
  node?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="uppercase tracking-luxe text-muted">{label}</dt>
      <dd
        className={`text-right text-green-900 ${mono ? "font-mono text-[9px]" : ""}`}
      >
        {node ?? value}
      </dd>
    </div>
  );
}
