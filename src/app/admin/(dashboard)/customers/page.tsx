import { AdminBody, AdminHeader, DataTable, StatCard, Td, Th } from "@/components/admin/shell";
import { Badge } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/utils";
import { getCustomers, getCustomerStats } from "@/services/customers";
import { Repeat, UserCheck, Users } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Customers" };

export default async function AdminCustomersPage({
  searchParams,
}: PageProps<"/admin/customers">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.toLowerCase() : "";

  const [all, stats] = await Promise.all([getCustomers(), getCustomerStats()]);

  const customers = all.filter(
    (c) =>
      !q ||
      c.name.toLowerCase().includes(q) ||
      c.email.toLowerCase().includes(q) ||
      (c.phone ?? "").includes(q),
  );

  return (
    <>
      <AdminHeader
        title="Customers"
        description="Everyone who has registered or ordered."
      />

      <AdminBody className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard label="Total Customers" value={String(stats.total)} icon={Users} />
          <StatCard
            label="Placed an Order"
            value={String(stats.withOrders)}
            icon={UserCheck}
          />
          <StatCard
            label="Repeat Buyers"
            value={String(stats.repeat)}
            icon={Repeat}
          />
          <StatCard label="Guest Checkouts" value={String(stats.guests)} />
        </div>

        <form className="flex items-center gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name, email or phone"
            aria-label="Search customers"
            className="w-64 rounded-[2px] border border-line bg-beige-50 px-3 py-2 text-[11px] text-green-900 outline-none focus:border-green-700"
          />
        </form>

        <div className="border border-line bg-beige-50">
          <DataTable
            empty={customers.length === 0}
            head={
              <>
                <Th>Customer</Th>
                <Th>Contact</Th>
                <Th className="text-center">Orders</Th>
                <Th className="text-right">Total Spent</Th>
                <Th>Last Order</Th>
                <Th className="text-center">Type</Th>
              </>
            }
          >
            {customers.map((c) => (
              <tr key={c.id} className="hover:bg-beige-100/60">
                <Td>
                  <Link
                    href={`/admin/customers/${encodeURIComponent(c.email)}`}
                    className="text-[11px] text-green-900 transition-colors hover:text-green-600"
                  >
                    {c.name}
                  </Link>
                </Td>
                <Td>
                  <span className="block text-[10px] text-ink-soft">{c.email}</span>
                  {c.phone && (
                    <span className="block text-[10px] text-muted">{c.phone}</span>
                  )}
                </Td>
                <Td className="text-center text-[11px]">{c.orderCount}</Td>
                <Td className="text-right text-[11px] text-green-800">
                  {formatINR(c.totalSpent)}
                </Td>
                <Td className="text-[10px] text-muted">
                  {c.lastOrderAt ? formatDate(c.lastOrderAt) : "—"}
                </Td>
                <Td className="text-center">
                  <Badge tone={c.isGuest ? "outline" : "green"}>
                    {c.isGuest ? "Guest" : "Member"}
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
