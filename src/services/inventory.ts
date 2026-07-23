import "server-only";

import { db, newId } from "./db";
import type { InventoryLog, Product, StockChangeReason } from "@/types";

/**
 * Inventory history (Spec Doc 1B §Inventory). Every stock movement writes an
 * immutable log entry, so the owner can see exactly how a product's stock
 * reached its current level and who changed it.
 */

export async function logStockChange(input: {
  product: Pick<Product, "id" | "title">;
  variantId?: string;
  previousStock: number;
  newStock: number;
  reason: StockChangeReason;
  note?: string;
  userId?: string | null;
  userName?: string;
}): Promise<void> {
  // A no-op change (e.g. an edit that didn't touch stock) isn't worth logging.
  if (input.previousStock === input.newStock) return;

  const entry: InventoryLog = {
    id: newId("inv"),
    productId: input.product.id,
    productTitle: input.product.title,
    variantId: input.variantId,
    previousStock: input.previousStock,
    newStock: input.newStock,
    change: input.newStock - input.previousStock,
    reason: input.reason,
    note: input.note,
    userId: input.userId ?? null,
    userName: input.userName,
    at: new Date().toISOString(),
  };

  // Best effort — a logging hiccup must never fail the stock operation itself.
  await db.set("inventory_logs", entry).catch(() => {});
}

export interface InventoryLogQuery {
  productId?: string;
  reason?: StockChangeReason | "all";
  search?: string;
  limit?: number;
}

export async function getInventoryLogs(query: InventoryLogQuery = {}) {
  const { productId, reason = "all", search, limit = 200 } = query;
  const q = search?.trim().toLowerCase();

  const all = await db.list<InventoryLog>("inventory_logs");

  return all
    .filter((l) => (productId ? l.productId === productId : true))
    .filter((l) => (reason === "all" ? true : l.reason === reason))
    .filter(
      (l) =>
        !q ||
        l.productTitle.toLowerCase().includes(q) ||
        (l.note ?? "").toLowerCase().includes(q) ||
        (l.userName ?? "").toLowerCase().includes(q),
    )
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit);
}
