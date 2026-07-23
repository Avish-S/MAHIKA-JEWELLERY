import "server-only";

import { db } from "./db";
import type { Warehouse } from "@/types";

/** Fulfilment warehouses (Multi-warehouse support). */

export async function getWarehouses(includeInactive = true): Promise<Warehouse[]> {
  const all = await db.list<Warehouse>("warehouses");
  return all
    .filter((w) => includeInactive || w.active)
    .sort((a, b) => (a.isDefault === b.isDefault ? a.name.localeCompare(b.name) : a.isDefault ? -1 : 1));
}

export async function getWarehouse(id: string) {
  return db.get<Warehouse>("warehouses", id);
}

/** The default warehouse, used when a product has no assignment. */
export async function getDefaultWarehouse(): Promise<Warehouse | null> {
  const all = await getWarehouses();
  return all.find((w) => w.isDefault) ?? all[0] ?? null;
}

/** Resolve a product's warehouse, falling back to the default. */
export async function resolveWarehouse(
  warehouseId: string | undefined,
  all?: Warehouse[],
): Promise<Warehouse | null> {
  const list = all ?? (await getWarehouses());
  return (
    list.find((w) => w.id === warehouseId) ??
    list.find((w) => w.isDefault) ??
    list[0] ??
    null
  );
}
