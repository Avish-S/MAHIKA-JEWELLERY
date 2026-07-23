import { updateReturnAction } from "@/app/actions/returns";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Select, Textarea } from "@/components/ui/input";
import { Badge } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/utils";
import { db } from "@/services/db";
import type { Order, ReturnRequest, ReturnStatus } from "@/types";
import Link from "next/link";

export const metadata = { title: "Returns" };

const STATUSES: ReturnStatus[] = [
  "requested",
  "approved",
  "rejected",
  "picked_up",
  "inspected",
  "refunded",
];

const TONE: Record<ReturnStatus, "green" | "gold" | "danger" | "neutral"> = {
  requested: "gold",
  approved: "gold",
  rejected: "danger",
  picked_up: "gold",
  inspected: "gold",
  refunded: "green",
};

export default async function AdminReturnsPage() {
  const [returns, orders] = await Promise.all([
    db.list<ReturnRequest>("returns"),
    db.list<Order>("orders"),
  ]);

  const orderById = new Map(orders.map((o) => [o.id, o]));
  const sorted = [...returns].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  const open = sorted.filter((r) => !["refunded", "rejected"].includes(r.status));
  const closed = sorted.filter((r) => ["refunded", "rejected"].includes(r.status));

  return (
    <>
      <AdminHeader
        title="Returns"
        description={`${open.length} open · ${closed.length} closed`}
      />

      <AdminBody className="flex flex-col gap-4">
        <p className="border border-line bg-beige-50 px-4 py-3 text-[11px] leading-relaxed text-muted">
          Marking a return <strong className="text-green-900">refunded</strong> issues
          the refund through the payment provider and puts the items back into stock.
          That happens once, at that step — approving alone does not move inventory.
        </p>

        {sorted.length === 0 && (
          <Panel>
            <p className="py-10 text-center text-[11px] text-muted">
              No return requests.
            </p>
          </Panel>
        )}

        {[...open, ...closed].map((request) => {
          const order = orderById.get(request.orderId);

          return (
            <Panel
              key={request.id}
              title={order?.orderNumber ?? request.orderId}
              description={`Requested ${formatDate(request.createdAt)}`}
              actions={<Badge tone={TONE[request.status]}>{request.status.replace(/_/g, " ")}</Badge>}
            >
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_260px]">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-luxe text-muted">
                    Reason
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-ink-soft">
                    {request.reason}
                  </p>

                  {order && (
                    <>
                      <p className="mt-3 text-[10px] font-semibold uppercase tracking-luxe text-muted">
                        Items
                      </p>
                      <ul className="mt-1 flex flex-col gap-1">
                        {order.items.map((item) => (
                          <li
                            key={item.productId}
                            className="flex justify-between gap-3 text-[11px]"
                          >
                            <span className="text-ink-soft">
                              {item.title} × {item.quantity}
                            </span>
                            <span className="text-green-800">
                              {formatINR(item.price * item.quantity)}
                            </span>
                          </li>
                        ))}
                      </ul>

                      <div className="mt-3 flex items-center gap-3">
                        <Link
                          href={`/admin/orders/${order.id}`}
                          className="text-[10px] uppercase tracking-luxe text-green-800 transition-colors hover:text-green-600"
                        >
                          View order
                        </Link>
                        <span className="text-[10px] text-muted">
                          Order total {formatINR(order.totals.total)}
                        </span>
                      </div>
                    </>
                  )}

                  {request.refundAmount !== undefined && (
                    <p className="mt-3 text-[11px] text-green-600">
                      Refunded {formatINR(request.refundAmount)}
                    </p>
                  )}
                </div>

                <form action={updateReturnAction} className="flex flex-col gap-2">
                  <input type="hidden" name="id" value={request.id} />
                  <Select
                    name="status"
                    defaultValue={request.status}
                    aria-label="Return status"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s.replace(/_/g, " ")}
                      </option>
                    ))}
                  </Select>
                  <Textarea
                    name="note"
                    defaultValue={request.adminNote}
                    placeholder="Note (optional)"
                    className="min-h-14"
                  />
                  <Button type="submit" size="sm">
                    Update
                  </Button>
                </form>
              </div>
            </Panel>
          );
        })}
      </AdminBody>
    </>
  );
}
