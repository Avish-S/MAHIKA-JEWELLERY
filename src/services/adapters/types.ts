/**
 * The storage contract the whole app is written against. Two implementations
 * exist — `local` (JSON file, used until Supabase keys are supplied) and
 * `supabase` (production). Nothing above this layer knows which is in use.
 */

export type CollectionName =
  | "users"
  | "products"
  | "categories"
  | "collections"
  | "filter_groups"
  | "filter_options"
  | "orders"
  | "coupons"
  | "reviews"
  | "returns"
  | "notifications"
  | "settings"
  | "homepage_sections"
  | "navigation"
  | "media"
  | "audit_logs"
  | "warehouses"
  | "inventory_logs";

export interface Doc {
  id: string;
}

export interface Adapter {
  list<T extends Doc>(collection: CollectionName): Promise<T[]>;
  get<T extends Doc>(collection: CollectionName, id: string): Promise<T | null>;
  set<T extends Doc>(collection: CollectionName, doc: T): Promise<T>;
  update<T extends Doc>(
    collection: CollectionName,
    id: string,
    patch: Partial<T>,
  ): Promise<T>;
  remove(collection: CollectionName, id: string): Promise<void>;
  /**
   * Atomically read-modify-write a single document. Supabase implements this
   * with optimistic concurrency — required so concurrent checkouts cannot oversell
   * stock (Spec Doc 3B §Inventory Engine).
   */
  transact<T extends Doc>(
    collection: CollectionName,
    id: string,
    mutate: (current: T | null) => T | null,
  ): Promise<T | null>;
}
