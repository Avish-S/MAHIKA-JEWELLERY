import "server-only";

import { db } from "./db";
import type { Order, User } from "@/types";

/**
 * Customer directory for the admin panel. Combines the user profile with a
 * summary of their orders, plus guest customers (orders placed without an
 * account, keyed by email) so the owner sees everyone who has ever bought.
 */

export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone?: string;
  isGuest: boolean;
  orderCount: number;
  totalSpent: number;
  lastOrderAt?: string;
  createdAt?: string;
}

export async function getCustomers(): Promise<CustomerRow[]> {
  const [users, orders] = await Promise.all([
    db.list<User>("users"),
    db.list<Order>("orders"),
  ]);

  const paidByEmail = new Map<string, Order[]>();
  for (const order of orders) {
    const key = order.email.toLowerCase();
    paidByEmail.set(key, [...(paidByEmail.get(key) ?? []), order]);
  }

  const rows: CustomerRow[] = [];
  const seenEmails = new Set<string>();

  // Registered customers first (skip staff/admin — this is the customer list).
  for (const user of users) {
    if (user.role !== "customer") continue;
    const key = user.email.toLowerCase();
    seenEmails.add(key);
    const theirOrders = paidByEmail.get(key) ?? [];
    rows.push(summarise(user.id, user.name, user.email, user.phone, false, theirOrders, user.createdAt));
  }

  // Guest customers — bought without registering.
  for (const [email, theirOrders] of paidByEmail) {
    if (seenEmails.has(email)) continue;
    const first = theirOrders[0];
    rows.push(
      summarise(
        `guest:${email}`,
        first.address.fullName,
        first.email,
        first.phone,
        true,
        theirOrders,
      ),
    );
  }

  return rows.sort((a, b) => b.totalSpent - a.totalSpent);
}

function summarise(
  id: string,
  name: string,
  email: string,
  phone: string | undefined,
  isGuest: boolean,
  orders: Order[],
  createdAt?: string,
): CustomerRow {
  const paid = orders.filter(
    (o) => o.payment.status === "paid" && o.status !== "cancelled",
  );
  const totalSpent = paid.reduce((sum, o) => sum + o.totals.total, 0);
  const lastOrderAt = orders
    .map((o) => o.createdAt)
    .sort((a, b) => b.localeCompare(a))[0];

  return {
    id,
    name,
    email,
    phone,
    isGuest,
    orderCount: paid.length,
    totalSpent,
    lastOrderAt,
    createdAt,
  };
}

/** A single customer's orders, by email (covers guests and members). */
export async function getCustomerOrders(email: string) {
  const orders = await db.list<Order>("orders");
  return orders
    .filter((o) => o.email.toLowerCase() === email.toLowerCase())
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getCustomerStats() {
  const rows = await getCustomers();
  const withOrders = rows.filter((r) => r.orderCount > 0);
  return {
    total: rows.length,
    withOrders: withOrders.length,
    guests: rows.filter((r) => r.isGuest).length,
    repeat: rows.filter((r) => r.orderCount > 1).length,
  };
}
