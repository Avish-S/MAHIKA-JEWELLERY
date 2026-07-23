import "server-only";

import { db } from "./db";
import type { Order, OrderItem, OrderShipment, Product, Settings } from "@/types";

/**
 * Shiprocket integration (Spec Doc 3B §Shiprocket Integration).
 *
 * Falls back to the admin's own shipping rules when credentials are absent, so
 * rates and ETAs are still real numbers the owner configured — just not
 * courier-quoted.
 */

const EMAIL = process.env.SHIPROCKET_EMAIL;
const PASSWORD = process.env.SHIPROCKET_PASSWORD;

export const shiprocketConfigured = Boolean(EMAIL && PASSWORD);

const API = "https://apiv2.shiprocket.in/v1/external";

/** Shiprocket tokens last ~10 days; cache in module scope to avoid re-auth. */
let cachedToken: { token: string; expires: number } | null = null;

async function getToken() {
  if (cachedToken && cachedToken.expires > Date.now()) return cachedToken.token;

  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: EMAIL, password: PASSWORD }),
  });

  if (!res.ok) throw new Error(`Shiprocket auth failed (${res.status})`);

  const data = (await res.json()) as { token: string };
  cachedToken = { token: data.token, expires: Date.now() + 9 * 86_400_000 };
  return data.token;
}

export interface ShippingRate {
  courier: string;
  rate: number;
  estimatedDays: number;
  source: "shiprocket" | "settings";
}

/** Rate for a delivery PIN code. Falls back to the configured flat rule. */
export async function getShippingRate(
  deliveryPincode: string,
  weightGrams: number,
  subtotal: number,
  settings: Settings,
): Promise<ShippingRate> {
  const fallback = (): ShippingRate => ({
    courier: "Standard Delivery",
    rate:
      settings.shipping.freeShippingThreshold > 0 &&
      subtotal >= settings.shipping.freeShippingThreshold
        ? 0
        : settings.shipping.flatRate,
    estimatedDays: settings.shipping.estimatedDaysMax,
    source: "settings",
  });

  if (!shiprocketConfigured) return fallback();

  try {
    const token = await getToken();
    const params = new URLSearchParams({
      pickup_postcode: settings.shipping.pickupPincode,
      delivery_postcode: deliveryPincode,
      weight: String(Math.max(0.1, weightGrams / 1000)),
      cod: "0",
    });

    const res = await fetch(`${API}/courier/serviceability?${params}`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!res.ok) return fallback();

    const data = (await res.json()) as {
      data?: {
        available_courier_companies?: {
          courier_name: string;
          rate: number;
          estimated_delivery_days: string;
        }[];
      };
    };

    const couriers = data.data?.available_courier_companies ?? [];
    if (!couriers.length) return fallback();

    // Cheapest serviceable courier.
    const best = couriers.reduce((a, b) => (a.rate <= b.rate ? a : b));

    // Free shipping is the owner's promise, so it overrides the quoted rate.
    const free =
      settings.shipping.freeShippingThreshold > 0 &&
      subtotal >= settings.shipping.freeShippingThreshold;

    return {
      courier: best.courier_name,
      rate: free ? 0 : Math.round(best.rate * 100),
      estimatedDays: Number(best.estimated_delivery_days) || 5,
      source: "shiprocket",
    };
  } catch {
    // A courier API outage must never block a sale.
    return fallback();
  }
}

/** Package weight (kg) and dimensions (cm) for a shipment's items. */
function packageMetrics(items: OrderItem[], products: Map<string, Product>) {
  let grams = 0;
  let maxLen = 10;
  let maxWid = 10;
  let sumHeight = 0;
  for (const item of items) {
    const p = products.get(item.productId);
    grams += (p?.weightGrams ?? 30) * item.quantity;
    if (p?.dimensions) {
      maxLen = Math.max(maxLen, p.dimensions.lengthCm);
      maxWid = Math.max(maxWid, p.dimensions.widthCm);
      sumHeight += p.dimensions.heightCm * item.quantity;
    } else {
      sumHeight += 5 * item.quantity;
    }
  }
  return {
    weight: Math.max(0.1, grams / 1000),
    length: maxLen,
    breadth: maxWid,
    height: Math.max(3, sumHeight),
  };
}

/**
 * Creates the shipment(s) for an order after it's confirmed.
 *
 * Multi-warehouse: an order carries one `OrderShipment` per warehouse, and each
 * is dispatched from that warehouse's Shiprocket pickup location. Every shipment
 * is created independently so a split order becomes multiple Shiprocket
 * shipments with the correct pickup point and package metrics. Returns the
 * updated shipments array (awb, courier, tracking filled in).
 */
export async function createShipmentsForOrder(
  order: Order,
  settings: Settings,
): Promise<OrderShipment[]> {
  const products = new Map(
    (await db.list<Product>("products")).map((p) => [p.id, p]),
  );

  // Map the compact shipment item refs back to full order items (for SKU/price).
  const orderItemFor = (ref: { productId: string; variantId?: string }) =>
    order.items.find(
      (i) => i.productId === ref.productId && (i.variantId ?? null) === (ref.variantId ?? null),
    );

  const results: OrderShipment[] = [];

  for (const shipment of order.shipments) {
    const items = shipment.items
      .map(orderItemFor)
      .filter((i): i is OrderItem => Boolean(i));

    if (!shiprocketConfigured) {
      results.push({
        ...shipment,
        provider: "mock",
        shipmentId: `shp_mock_${order.orderNumber}_${shipment.warehouseId}`,
        awb: `MOCK${order.orderNumber.replace(/\D/g, "")}${shipment.warehouseName[0] ?? ""}`,
        courier: "Standard Delivery",
        trackingUrl: `/account/orders/${order.id}`,
        estimatedDelivery: new Date(
          Date.now() + settings.shipping.estimatedDaysMax * 86_400_000,
        ).toISOString(),
      });
      continue;
    }

    const token = await getToken();
    const pkg = packageMetrics(items, products);
    const subtotal = items.reduce((s, i) => s + (i.price / 100) * i.quantity, 0);

    const res = await fetch(`${API}/orders/create/adhoc`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        // One Shiprocket order per shipment; suffix keeps ids unique when split.
        order_id: `${order.orderNumber}-${shipment.warehouseId}`,
        order_date: order.createdAt.slice(0, 10),
        // The correct pickup location for THIS warehouse.
        pickup_location: shipment.pickupNickname,
        billing_customer_name: order.address.fullName,
        billing_address: order.address.line1,
        billing_address_2: order.address.line2 ?? "",
        billing_city: order.address.city,
        billing_pincode: order.address.pincode,
        billing_state: order.address.state,
        billing_country: "India",
        billing_email: order.email,
        billing_phone: order.phone,
        shipping_is_billing: true,
        order_items: items.map((i) => ({
          name: i.title,
          sku: i.sku,
          units: i.quantity,
          selling_price: i.price / 100,
        })),
        payment_method: "Prepaid",
        sub_total: subtotal,
        length: pkg.length,
        breadth: pkg.breadth,
        height: pkg.height,
        weight: pkg.weight,
      }),
    });

    if (!res.ok) {
      // Don't fail the whole order — keep this shipment as mock/pending so the
      // owner can create it manually, and continue with the others.
      results.push({ ...shipment, provider: "mock" });
      continue;
    }

    const data = (await res.json()) as {
      shipment_id: number;
      awb_code?: string;
      courier_name?: string;
    };

    results.push({
      ...shipment,
      provider: "shiprocket",
      shipmentId: String(data.shipment_id),
      awb: data.awb_code,
      courier: data.courier_name,
      trackingUrl: data.awb_code
        ? `https://shiprocket.co/tracking/${data.awb_code}`
        : undefined,
    });
  }

  return results;
}

/** Maps a Shiprocket webhook status onto our order timeline. */
export function mapShiprocketStatus(status: string): Order["status"] | null {
  const map: Record<string, Order["status"]> = {
    "AWB ASSIGNED": "packed",
    PICKED_UP: "shipped",
    "PICKED UP": "shipped",
    "IN TRANSIT": "shipped",
    SHIPPED: "shipped",
    "OUT FOR DELIVERY": "out_for_delivery",
    DELIVERED: "delivered",
    CANCELED: "cancelled",
    CANCELLED: "cancelled",
    RTO_DELIVERED: "returned",
  };

  return map[status.toUpperCase()] ?? null;
}
