import { auditCreate, db, newId } from "@/services/db";
import { appendTimeline } from "@/services/orders";
import { mapShiprocketStatus } from "@/services/shipping";
import type { Order } from "@/types";
import { NextResponse } from "next/server";

/**
 * Shiprocket tracking webhook (Spec Doc 3B: "sync tracking through webhooks,
 * update order timeline automatically").
 *
 * Shiprocket authenticates with a shared token in the x-api-key header. Without
 * a configured token we refuse the request outright rather than letting anyone
 * on the internet move orders to "delivered".
 */
export async function POST(request: Request) {
  const expected = process.env.SHIPROCKET_WEBHOOK_TOKEN;

  if (!expected) {
    return NextResponse.json(
      { message: "Webhook not configured." },
      { status: 503 },
    );
  }

  if (request.headers.get("x-api-key") !== expected) {
    return NextResponse.json({ message: "Unauthorised." }, { status: 401 });
  }

  const payload = (await request.json().catch(() => null)) as {
    order_id?: string;
    awb?: string;
    current_status?: string;
    courier_name?: string;
    etd?: string;
  } | null;

  if (!payload?.order_id || !payload.current_status) {
    return NextResponse.json({ message: "Malformed payload." }, { status: 400 });
  }

  // Shipment order ids are "<orderNumber>-<warehouseId>" (one per warehouse).
  const [baseOrderNumber] = payload.order_id.split(/-(?=wh_)/);
  const orders = await db.list<Order>("orders");
  const order = orders.find((o) => o.orderNumber === baseOrderNumber);

  // 200 on unknown orders: a 4xx makes Shiprocket retry forever for something
  // that will never resolve.
  if (!order) {
    return NextResponse.json({ message: "Unknown order — ignored." });
  }

  const status = mapShiprocketStatus(payload.current_status);

  // Match the specific shipment: by the warehouse suffix, else by AWB, else the
  // sole shipment.
  const suffixWarehouse = payload.order_id.slice(baseOrderNumber.length + 1);
  const target =
    order.shipments.find((s) => s.warehouseId === suffixWarehouse) ??
    order.shipments.find((s) => s.awb && s.awb === payload.awb) ??
    (order.shipments.length === 1 ? order.shipments[0] : undefined);

  const shipments = order.shipments.map((s) => {
    if (s !== target) return s;
    return {
      ...s,
      provider: "shiprocket" as const,
      awb: payload.awb ?? s.awb,
      courier: payload.courier_name ?? s.courier,
      estimatedDelivery: payload.etd ?? s.estimatedDelivery,
      trackingUrl: payload.awb
        ? `https://shiprocket.co/tracking/${payload.awb}`
        : s.trackingUrl,
      status: status ?? s.status,
    };
  });

  // The overall order status is the least-advanced shipment (a split order isn't
  // "delivered" until every parcel is).
  const RANK: Order["status"][] = [
    "confirmed",
    "packed",
    "shipped",
    "out_for_delivery",
    "delivered",
  ];
  const rankOf = (s: Order["status"]) => {
    const i = RANK.indexOf(s);
    return i === -1 ? RANK.length : i;
  };
  const overall = shipments
    .map((s) => s.status)
    .reduce((min, s) => (rankOf(s) < rankOf(min) ? s : min), "delivered" as Order["status"]);

  await db.update<Order>("orders", order.id, { shipments });

  if (overall !== order.status) {
    await appendTimeline(order.id, overall, `Shiprocket: ${payload.current_status}`);
    await db.set("notifications", {
      id: newId("ntf"),
      userId: order.userId,
      type: "shipping" as const,
      title: `Order ${order.orderNumber} — ${overall.replace(/_/g, " ")}`,
      body: `Your order status is now ${overall.replace(/_/g, " ")}.`,
      href: `/order/${order.id}`,
      read: false,
      ...auditCreate(),
    });
  }

  return NextResponse.json({ ok: true });
}
