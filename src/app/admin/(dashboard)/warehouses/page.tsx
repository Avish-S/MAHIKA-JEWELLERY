import { deleteWarehouseAction } from "@/app/actions/admin";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { WarehouseForm } from "@/components/admin/warehouse-form";
import { Badge } from "@/components/ui/primitives";
import { db } from "@/services/db";
import { getWarehouses } from "@/services/warehouses";
import type { Product } from "@/types";
import { Trash2 } from "lucide-react";

export const metadata = { title: "Warehouses" };

export default async function AdminWarehousesPage() {
  const [warehouses, products] = await Promise.all([
    getWarehouses(),
    db.list<Product>("products"),
  ]);

  // Products assigned per warehouse — shown so the owner can see the impact of
  // deactivating one, and because deletion is refused while any product uses it.
  const counts = new Map<string, number>();
  for (const p of products) {
    counts.set(p.warehouseId, (counts.get(p.warehouseId) ?? 0) + 1);
  }

  return (
    <>
      <AdminHeader
        title="Warehouses"
        description="Fulfilment locations. Orders split into one shipment per warehouse."
      />

      <AdminBody className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-4">
          <Panel>
            <p className="text-[11px] leading-relaxed text-ink-soft">
              Each product is assigned to a warehouse. When an order contains
              products from more than one, it is automatically split into
              separate shipments and each is booked with Shiprocket against that
              warehouse&rsquo;s{" "}
              <strong className="font-medium text-green-900">
                pickup nickname
              </strong>
              . Register the same names in the Shiprocket dashboard under
              Settings → Pickup Addresses, or bookings will fail.
            </p>
          </Panel>

          {warehouses.length === 0 && (
            <Panel>
              <p className="py-8 text-center text-[11px] text-muted">
                No warehouses yet. Create one on the right.
              </p>
            </Panel>
          )}

          {warehouses.map((warehouse) => {
            const used = counts.get(warehouse.id) ?? 0;

            return (
              <Panel
                key={warehouse.id}
                title={warehouse.name}
                description={`${used} product${used === 1 ? "" : "s"} fulfilled from here`}
                actions={
                  <div className="flex items-center gap-2">
                    {warehouse.isDefault && <Badge tone="gold">Default</Badge>}
                    {warehouse.active ? (
                      <Badge tone="green">Active</Badge>
                    ) : (
                      <Badge tone="neutral">Inactive</Badge>
                    )}
                    <form action={deleteWarehouseAction}>
                      <input type="hidden" name="id" value={warehouse.id} />
                      <button
                        type="submit"
                        disabled={used > 0}
                        title={
                          used > 0
                            ? "Reassign its products before deleting"
                            : `Delete ${warehouse.name}`
                        }
                        aria-label={`Delete ${warehouse.name}`}
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger] disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-line disabled:hover:text-muted"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                      </button>
                    </form>
                  </div>
                }
              >
                <dl className="mb-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10px] sm:grid-cols-4">
                  <Stat label="Code" value={warehouse.code || "—"} />
                  <Stat label="Pickup nickname" value={warehouse.pickupNickname} />
                  <Stat label="Phone" value={warehouse.phone || "—"} />
                  <Stat
                    label="Location"
                    value={
                      [warehouse.address.city, warehouse.address.pincode]
                        .filter(Boolean)
                        .join(" · ") || "—"
                    }
                  />
                </dl>

                <WarehouseForm warehouse={warehouse} />
              </Panel>
            );
          })}
        </div>

        <Panel title="New warehouse">
          <WarehouseForm />
        </Panel>
      </AdminBody>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="uppercase tracking-luxe text-muted">{label}</dt>
      <dd className="mt-0.5 break-words text-green-900">{value}</dd>
    </div>
  );
}
