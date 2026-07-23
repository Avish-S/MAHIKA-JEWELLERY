import { AdminBody, AdminHeader, Panel, StatCard } from "@/components/admin/shell";
import { Badge } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDate, formatINR } from "@/lib/utils";
import { getCustomerOrders } from "@/services/customers";
import { IndianRupee, Package } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

export const metadata = { title: "Customer" };

export default async function AdminCustomerPage({
  params,
}: PageProps<"/admin/customers/[email]">) {
  const { email: raw } = await params;
  const email = decodeURIComponent(raw);
  const orders = await getCustomerOrders(email);

  if (orders.length === 0) notFound();

  const paid = orders.filter(
    (o) => o.payment.status === "paid" && o.status !== "cancelled",
  );
  const totalSpent = paid.reduce((sum, o) => sum + o.totals.total, 0);
  const name = orders[0].address.fullName;
  const phone = orders[0].phone;
  const lastAddress = orders[0].address;

  return (
    <>
      <AdminHeader
        title={name}
        description={email}
        actions={
          <Button asChild size="sm" variant="ghost">
            <Link href="/admin/customers">Back</Link>
          </Button>
        }
      />

      <AdminBody className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
          <StatCard label="Orders" value={String(paid.length)} icon={Package} />
          <StatCard label="Total Spent" value={formatINR(totalSpent)} icon={IndianRupee} />
          <StatCard
            label="Avg Order"
            value={paid.length ? formatINR(Math.round(totalSpent / paid.length)) : "—"}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_280px]">
          <Panel title="Order history">
            <ul className="flex flex-col gap-2">
              {orders.map((order) => (
                <li
                  key={order.id}
                  className="flex flex-wrap items-center justify-between gap-2 border border-line bg-beige-100 p-3"
                >
                  <div>
                    <Link
                      href={`/admin/orders/${order.id}`}
                      className="font-mono text-[11px] text-green-900 transition-colors hover:text-green-600"
                    >
                      {order.orderNumber}
                    </Link>
                    <span className="ml-2 text-[10px] text-muted">
                      {formatDate(order.createdAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-green-800">
                      {formatINR(order.totals.total)}
                    </span>
                    <Badge
                      tone={
                        order.status === "delivered"
                          ? "green"
                          : order.status === "cancelled"
                            ? "danger"
                            : "gold"
                      }
                    >
                      {order.status.replace(/_/g, " ")}
                    </Badge>
                  </div>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Latest details">
            <address className="text-[11px] not-italic leading-relaxed text-ink-soft">
              <strong className="text-green-900">{name}</strong>
              <br />
              {lastAddress.line1}
              {lastAddress.line2 && (
                <>
                  <br />
                  {lastAddress.line2}
                </>
              )}
              <br />
              {lastAddress.city}, {lastAddress.state} {lastAddress.pincode}
              <br />
              <a href={`tel:${phone}`} className="transition-colors hover:text-green-700">
                {phone}
              </a>
              <br />
              <a
                href={`mailto:${email}`}
                className="transition-colors hover:text-green-700"
              >
                {email}
              </a>
            </address>
          </Panel>
        </div>
      </AdminBody>
    </>
  );
}
