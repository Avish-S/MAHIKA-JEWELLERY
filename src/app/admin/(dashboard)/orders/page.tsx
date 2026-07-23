import { AdminBody, AdminHeader, DataTable, Td, Th } from "@/components/admin/shell";
import { Badge } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDate, formatINR } from "@/lib/utils";
import { db } from "@/services/db";
import type { Order, OrderStatus } from "@/types";
import { Download, Search } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Orders" };

const STATUS_TONE: Record<OrderStatus, "green" | "gold" | "neutral" | "danger" | "outline"> = {
  pending_payment: "outline",
  confirmed: "gold",
  packed: "gold",
  shipped: "gold",
  out_for_delivery: "gold",
  delivered: "green",
  cancelled: "danger",
  returned: "neutral",
};

export default async function AdminOrdersPage({
  searchParams,
}: PageProps<"/admin/orders">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.toLowerCase() : "";
  const status = typeof params.status === "string" ? params.status : "all";

  const all = await db.list<Order>("orders");

  const orders = all
    .filter((o) => !o.archived)
    .filter((o) => (status === "all" ? true : o.status === status))
    .filter(
      (o) =>
        !q ||
        o.orderNumber.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.includes(q),
    )
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <AdminHeader
        title="Orders"
        description={`${orders.length} order${orders.length === 1 ? "" : "s"}`}
        actions={
          <Button asChild size="sm" variant="outline">
            <a href="/api/admin/orders/export" download>
              <Download className="h-3.5 w-3.5" aria-hidden />
              Export CSV
            </a>
          </Button>
        }
      />

      <AdminBody className="flex flex-col gap-4">
        <form className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              name="q"
              defaultValue={q}
              placeholder="Order number, email or phone"
              aria-label="Search orders"
              className="w-64 rounded-[2px] border border-line bg-beige-50 py-2 pl-7 pr-2 text-[11px] text-green-900 outline-none focus:border-green-700"
            />
          </div>

          <select
            name="status"
            defaultValue={status}
            aria-label="Filter by status"
            className="cursor-pointer rounded-[2px] border border-line bg-beige-50 px-2 py-2 text-[11px] text-green-900 outline-none focus:border-green-700"
          >
            <option value="all">All statuses</option>
            {Object.keys(STATUS_TONE).map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, " ")}
              </option>
            ))}
          </select>

          <Button type="submit" size="sm" variant="outline">
            Apply
          </Button>
        </form>

        <div className="border border-line bg-beige-50">
          <DataTable
            empty={orders.length === 0}
            head={
              <>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Date</Th>
                <Th className="text-center">Items</Th>
                <Th className="text-right">Total</Th>
                <Th className="text-center">Payment</Th>
                <Th className="text-center">Status</Th>
              </>
            }
          >
            {orders.map((order) => (
              <tr key={order.id} className="hover:bg-beige-100/60">
                <Td>
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="font-mono text-[11px] text-green-900 transition-colors hover:text-green-600"
                  >
                    {order.orderNumber}
                  </Link>
                </Td>
                <Td>
                  <span className="block text-[11px] text-green-900">
                    {order.address.fullName}
                  </span>
                  <span className="block text-[9px] text-muted">{order.email}</span>
                </Td>
                <Td className="text-[10px] text-muted">
                  {formatDate(order.createdAt)}
                </Td>
                <Td className="text-center text-[11px]">
                  {order.items.reduce((sum, i) => sum + i.quantity, 0)}
                </Td>
                <Td className="text-right text-[11px] text-green-800">
                  {formatINR(order.totals.total)}
                </Td>
                <Td className="text-center">
                  <Badge
                    tone={
                      order.payment.status === "paid"
                        ? "green"
                        : order.payment.status === "failed"
                          ? "danger"
                          : "outline"
                    }
                  >
                    {order.payment.status}
                  </Badge>
                </Td>
                <Td className="text-center">
                  <Badge tone={STATUS_TONE[order.status]}>
                    {order.status.replace(/_/g, " ")}
                  </Badge>
                </Td>
              </tr>
            ))}
          </DataTable>
        </div>
      </AdminBody>
    </>
  );
}
