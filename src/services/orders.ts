import "server-only";

import { computeTotals, unitPriceFor, type PricedLine } from "@/lib/pricing";
import { getSettings } from "./cms";
import { auditCreate, auditUpdate, db, newId } from "./db";
import { logStockChange } from "./inventory";
import { getWarehouses, resolveWarehouse } from "./warehouses";
import type {
  Address,
  CartLine,
  Coupon,
  Order,
  OrderItem,
  OrderShipment,
  Product,
} from "@/types";

/**
 * Order lifecycle (Spec Doc 3B §Order Workflow, §Inventory Engine).
 *
 *   Cart → Checkout → Razorpay → Payment Verification → Order Created
 *        → Stock Deducted → Shipment Created → Tracking Synced
 *
 * Stock is only ever reduced after a verified payment, and only through
 * `reserveStock`, which is transactional.
 */

export interface PreparedCart {
  lines: PricedLine[];
  items: OrderItem[];
  totals: ReturnType<typeof computeTotals>;
  issues: string[];
  /** Why the supplied coupon did not apply, or null when it did (or none was). */
  couponError: string | null;
}

/**
 * Resolves a client cart into server-priced lines.
 *
 * Everything monetary is recomputed from the database here — the client only
 * ever supplies ids and quantities.
 */
export async function prepareCart(
  cart: CartLine[],
  couponCode?: string | null,
): Promise<PreparedCart> {
  const settings = await getSettings();
  const products = await db.list<Product>("products");
  const byId = new Map(products.map((p) => [p.id, p]));

  const lines: PricedLine[] = [];
  const items: OrderItem[] = [];
  const issues: string[] = [];

  for (const line of cart) {
    const product = byId.get(line.productId);

    if (!product || product.status !== "active") {
      issues.push("An item in your bag is no longer available and was removed.");
      continue;
    }

    const available = line.variantId
      ? (product.variants.find((v) => v.id === line.variantId)?.stock ?? 0)
      : product.stock;

    if (available <= 0) {
      issues.push(`${product.title} is out of stock and was removed.`);
      continue;
    }

    // Clamp rather than reject — the shopper keeps what we can actually ship.
    const quantity = Math.min(line.quantity, available);
    if (quantity < line.quantity) {
      issues.push(
        `Only ${available} × ${product.title} left — your quantity was reduced.`,
      );
    }

    const unitPrice = unitPriceFor(product, line.variantId);

    lines.push({
      product,
      variantId: line.variantId,
      quantity,
      unitPrice,
      lineTotal: unitPrice * quantity,
      gstRate: product.gstRate || settings.tax.defaultGstRate,
    });

    items.push({
      productId: product.id,
      variantId: line.variantId,
      title: product.title,
      image: product.images[0]?.url ?? "",
      sku: product.sku,
      // Snapshot the price — a later price change must not rewrite history.
      price: unitPrice,
      quantity,
      gstRate: product.gstRate || settings.tax.defaultGstRate,
    });
  }

  let coupon: Coupon | null = null;
  let unknownCoupon = false;

  if (couponCode?.trim()) {
    const coupons = await db.list<Coupon>("coupons");
    coupon =
      coupons.find(
        (c) => c.code.toUpperCase() === couponCode.trim().toUpperCase(),
      ) ?? null;

    // A code that matches nothing has to be reported explicitly. `computeTotals`
    // only explains coupons it can see, so without this a mistyped code would
    // apply no discount and show no error — the Apply button would look broken.
    unknownCoupon = !coupon;
  }

  const totals = computeTotals({ lines, settings, coupon });

  return {
    lines,
    items,
    totals,
    issues,
    couponError: unknownCoupon
      ? "That coupon code isn’t valid."
      : (totals.couponError ?? null),
  };
}

/** Sequential, human-readable order number. */
export async function nextOrderNumber() {
  const orders = await db.list<Order>("orders");
  const year = new Date().getFullYear();
  const prefix = `MHK${year}`;

  const highest = orders
    .map((o) => o.orderNumber)
    .filter((n) => n.startsWith(prefix))
    .map((n) => Number(n.slice(prefix.length)))
    .filter((n) => Number.isFinite(n))
    .reduce((max, n) => Math.max(max, n), 0);

  return `${prefix}${String(highest + 1).padStart(5, "0")}`;
}

/**
 * Atomically decrements stock for every line (Spec Doc 3B §Inventory Engine:
 * "Prevent overselling — use transactions for atomic stock decrements").
 *
 * Each product is decremented inside its own transaction that re-reads current
 * stock, so two checkouts racing for the last piece cannot both succeed. If any
 * line fails, the already-applied decrements are rolled back — the adapter cannot
 * span a transaction across an unbounded set of documents, so compensation is
 * the honest approach here rather than pretending it is one atomic write.
 */
export async function reserveStock(items: OrderItem[], note?: string) {
  const applied: OrderItem[] = [];

  for (const item of items) {
    let prevStock = 0;
    let nextStock = 0;

    const result = await db.transact<Product>("products", item.productId, (current) => {
      if (!current) return null;

      if (item.variantId) {
        const variant = current.variants.find((v) => v.id === item.variantId);
        if (!variant || variant.stock < item.quantity) return null;
        prevStock = variant.stock;
        nextStock = variant.stock - item.quantity;

        return {
          ...current,
          variants: current.variants.map((v) =>
            v.id === item.variantId ? { ...v, stock: v.stock - item.quantity } : v,
          ),
          updatedAt: new Date().toISOString(),
        };
      }

      if (current.stock < item.quantity) return null;
      prevStock = current.stock;
      nextStock = current.stock - item.quantity;

      return {
        ...current,
        stock: current.stock - item.quantity,
        updatedAt: new Date().toISOString(),
      };
    });

    if (result === null) {
      await releaseStock(applied);
      return {
        ok: false as const,
        error: `${item.title} sold out while you were checking out. Your payment has not been captured.`,
      };
    }

    await logStockChange({
      product: { id: item.productId, title: item.title },
      variantId: item.variantId,
      previousStock: prevStock,
      newStock: nextStock,
      reason: "order",
      note,
      userId: null,
    });

    applied.push(item);
  }

  return { ok: true as const };
}

/** Puts stock back — used for rollback, cancellation and accepted returns. */
export async function releaseStock(
  items: OrderItem[],
  reason: "order" | "return" | "cancellation" = "order",
  note?: string,
) {
  for (const item of items) {
    let prevStock = 0;
    let nextStock = 0;

    await db.transact<Product>("products", item.productId, (current) => {
      if (!current) return null;

      if (item.variantId) {
        const variant = current.variants.find((v) => v.id === item.variantId);
        prevStock = variant?.stock ?? 0;
        nextStock = prevStock + item.quantity;
        return {
          ...current,
          variants: current.variants.map((v) =>
            v.id === item.variantId ? { ...v, stock: v.stock + item.quantity } : v,
          ),
          updatedAt: new Date().toISOString(),
        };
      }

      prevStock = current.stock;
      nextStock = current.stock + item.quantity;
      return {
        ...current,
        stock: current.stock + item.quantity,
        updatedAt: new Date().toISOString(),
      };
    });

    await logStockChange({
      product: { id: item.productId, title: item.title },
      variantId: item.variantId,
      previousStock: prevStock,
      newStock: nextStock,
      reason,
      note,
      userId: null,
    });
  }
}

/** Increments a coupon's redemption counter. */
export async function consumeCoupon(code: string) {
  const coupons = await db.list<Coupon>("coupons");
  const coupon = coupons.find((c) => c.code.toUpperCase() === code.toUpperCase());
  if (!coupon) return;

  await db.transact<Coupon>("coupons", coupon.id, (current) =>
    current ? { ...current, usedCount: current.usedCount + 1 } : null,
  );
}

/**
 * Splits an order's items into one shipment per warehouse (Multi-warehouse
 * support). Each item's product carries a `warehouseId`; items are grouped by
 * it, and each group becomes a shipment that will dispatch from that warehouse's
 * Shiprocket pickup location.
 */
export async function buildShipments(items: OrderItem[]): Promise<OrderShipment[]> {
  const [products, warehouses] = await Promise.all([
    db.list<Product>("products"),
    getWarehouses(),
  ]);
  const productById = new Map(products.map((p) => [p.id, p]));

  // Group item indices by warehouse id.
  const groups = new Map<string, OrderItem[]>();
  for (const item of items) {
    const product = productById.get(item.productId);
    const warehouse = await resolveWarehouse(product?.warehouseId, warehouses);
    const key = warehouse?.id ?? "unassigned";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }

  return [...groups.entries()].map(([warehouseId, groupItems]) => {
    const warehouse = warehouses.find((w) => w.id === warehouseId);
    return {
      id: newId("shp"),
      warehouseId,
      warehouseName: warehouse?.name ?? "Default Warehouse",
      pickupNickname: warehouse?.pickupNickname ?? "Primary",
      items: groupItems.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        quantity: i.quantity,
      })),
      provider: "mock" as const,
      status: "confirmed" as const,
    };
  });
}

export async function createOrder(input: {
  userId: string | null;
  email: string;
  phone: string;
  address: Address;
  items: OrderItem[];
  totals: Order["totals"];
  payment: Order["payment"];
}): Promise<Order> {
  const shipments = await buildShipments(input.items);

  const order: Order = {
    id: newId("ord"),
    orderNumber: await nextOrderNumber(),
    userId: input.userId,
    email: input.email,
    phone: input.phone,
    items: input.items,
    totals: input.totals,
    address: input.address,
    status: "confirmed",
    timeline: [
      {
        status: "confirmed",
        at: new Date().toISOString(),
        note:
          shipments.length > 1
            ? `Payment verified. Order split into ${shipments.length} shipments across warehouses.`
            : "Payment verified and order confirmed.",
      },
    ],
    payment: input.payment,
    shipments,
    archived: false,
    ...auditCreate(input.userId),
  };

  await db.set("orders", order);
  return order;
}

export async function getOrder(id: string) {
  return db.get<Order>("orders", id);
}

export async function getOrdersForUser(userId: string) {
  const orders = await db.list<Order>("orders");
  return orders
    .filter((o) => o.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function appendTimeline(
  orderId: string,
  status: Order["status"],
  note?: string,
) {
  const order = await db.get<Order>("orders", orderId);
  if (!order) return null;

  // Webhooks retry; don't stack duplicate rows for a status we already logged.
  if (order.status === status) return order;

  return db.update<Order>("orders", orderId, {
    status,
    timeline: [...order.timeline, { status, at: new Date().toISOString(), note }],
    ...auditUpdate(),
  });
}
