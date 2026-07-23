import "server-only";

import { db } from "./db";
import type { Order, Product, ReturnRequest, Review } from "@/types";

/**
 * Dashboard metrics (Spec Doc 1B §Analytics).
 *
 * Everything is derived from real order documents — no synthetic numbers. On a
 * fresh install with no orders these legitimately read zero, which is the
 * honest answer and what the owner should see.
 */

export interface DashboardStats {
  revenue: number;
  revenueThisMonth: number;
  orderCount: number;
  ordersThisMonth: number;
  averageOrderValue: number;
  pendingOrders: number;
  lowStock: Product[];
  outOfStock: number;
  pendingReviews: number;
  openReturns: number;
  monthly: { month: string; revenue: number; orders: number }[];
  topProducts: { product: Product; units: number; revenue: number }[];
  recentOrders: Order[];
}

/** Orders that represent money actually collected. */
const isPaid = (order: Order) =>
  order.payment.status === "paid" && order.status !== "cancelled";

export async function getDashboardStats(): Promise<DashboardStats> {
  const [orders, products, reviews, returns] = await Promise.all([
    db.list<Order>("orders"),
    db.list<Product>("products"),
    db.list<Review>("reviews"),
    db.list<ReturnRequest>("returns"),
  ]);

  const paid = orders.filter(isPaid);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const revenue = paid.reduce((sum, o) => sum + o.totals.total, 0);
  const thisMonth = paid.filter((o) => o.createdAt >= monthStart);
  const revenueThisMonth = thisMonth.reduce((sum, o) => sum + o.totals.total, 0);

  // Last 6 months, oldest first.
  const monthly: DashboardStats["monthly"] = [];
  for (let i = 5; i >= 0; i--) {
    const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const inMonth = paid.filter(
      (o) =>
        o.createdAt >= start.toISOString() && o.createdAt < end.toISOString(),
    );
    monthly.push({
      month: start.toLocaleString("en-IN", { month: "short" }),
      revenue: inMonth.reduce((sum, o) => sum + o.totals.total, 0),
      orders: inMonth.length,
    });
  }

  // Units sold per product, from paid orders only.
  const unitsByProduct = new Map<string, { units: number; revenue: number }>();
  for (const order of paid) {
    for (const item of order.items) {
      const current = unitsByProduct.get(item.productId) ?? { units: 0, revenue: 0 };
      unitsByProduct.set(item.productId, {
        units: current.units + item.quantity,
        revenue: current.revenue + item.price * item.quantity,
      });
    }
  }

  const productById = new Map(products.map((p) => [p.id, p]));
  const topProducts = [...unitsByProduct.entries()]
    .map(([id, stats]) => ({ product: productById.get(id), ...stats }))
    .filter((row): row is { product: Product; units: number; revenue: number } =>
      Boolean(row.product),
    )
    .sort((a, b) => b.units - a.units)
    .slice(0, 5);

  const active = products.filter((p) => p.status !== "archived");

  return {
    revenue,
    revenueThisMonth,
    orderCount: paid.length,
    ordersThisMonth: thisMonth.length,
    averageOrderValue: paid.length ? Math.round(revenue / paid.length) : 0,
    pendingOrders: orders.filter((o) =>
      ["confirmed", "packed"].includes(o.status),
    ).length,
    lowStock: active
      .filter((p) => p.stock > 0 && p.stock <= p.lowStockThreshold)
      .sort((a, b) => a.stock - b.stock)
      .slice(0, 8),
    outOfStock: active.filter((p) => p.stock <= 0).length,
    pendingReviews: reviews.filter((r) => !r.approved).length,
    openReturns: returns.filter(
      (r) => !["refunded", "rejected"].includes(r.status),
    ).length,
    monthly,
    topProducts,
    recentOrders: [...orders]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 6),
  };
}
