import { AdminBody, AdminHeader, Panel, StatCard } from "@/components/admin/shell";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { formatINR } from "@/lib/utils";
import { getDashboardStats } from "@/services/analytics";
import { db } from "@/services/db";
import type { Coupon, Order, Product } from "@/types";
import { IndianRupee, Package, Percent, TrendingUp } from "lucide-react";

export const metadata = { title: "Analytics" };

export default async function AdminAnalyticsPage() {
  const [stats, orders, products, coupons] = await Promise.all([
    getDashboardStats(),
    db.list<Order>("orders"),
    db.list<Product>("products"),
    db.list<Coupon>("coupons"),
  ]);

  const paid = orders.filter(
    (o) => o.payment.status === "paid" && o.status !== "cancelled",
  );

  const unitsSold = paid.reduce(
    (sum, o) => sum + o.items.reduce((s, i) => s + i.quantity, 0),
    0,
  );

  const returned = orders.filter((o) => o.status === "returned").length;
  const returnRate = paid.length ? (returned / paid.length) * 100 : 0;

  // Revenue by category, from real order items.
  const productById = new Map(products.map((p) => [p.id, p]));
  const byCategory = new Map<string, number>();
  for (const order of paid) {
    for (const item of order.items) {
      const product = productById.get(item.productId);
      if (!product) continue;
      byCategory.set(
        product.categoryId,
        (byCategory.get(product.categoryId) ?? 0) + item.price * item.quantity,
      );
    }
  }

  const categories = await db.list<{ id: string; name: string }>("categories");
  const categoryName = new Map(categories.map((c) => [c.id, c.name]));

  const categoryRows = [...byCategory.entries()]
    .map(([id, revenue]) => ({ name: categoryName.get(id) ?? "Unknown", revenue }))
    .sort((a, b) => b.revenue - a.revenue);

  const maxCategory = Math.max(...categoryRows.map((r) => r.revenue), 1);
  const usedCoupons = coupons.filter((c) => c.usedCount > 0);

  return (
    <>
      <AdminHeader
        title="Analytics"
        description="Everything here is computed from real orders."
      />

      <AdminBody className="flex flex-col gap-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Revenue"
            value={formatINR(stats.revenue)}
            hint="Paid orders only"
            icon={IndianRupee}
          />
          <StatCard
            label="Units Sold"
            value={String(unitsSold)}
            hint={`${paid.length} order${paid.length === 1 ? "" : "s"}`}
            icon={Package}
          />
          <StatCard
            label="Average Order"
            value={formatINR(stats.averageOrderValue)}
            icon={TrendingUp}
          />
          <StatCard
            label="Return Rate"
            value={`${returnRate.toFixed(1)}%`}
            hint={`${returned} returned`}
            icon={Percent}
            tone={returnRate > 10 ? "warning" : "default"}
          />
        </div>

        <Panel title="Revenue — last 6 months">
          <RevenueChart data={stats.monthly} />
        </Panel>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Panel title="Revenue by category">
            {categoryRows.length === 0 ? (
              <p className="py-8 text-center text-[11px] text-muted">
                No sales yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {categoryRows.map((row) => (
                  <li key={row.name} className="flex items-center gap-3">
                    <span className="w-24 shrink-0 truncate text-[10px] text-ink-soft">
                      {row.name}
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-beige-300">
                      <span
                        className="block h-full rounded-full bg-green-700"
                        style={{ width: `${(row.revenue / maxCategory) * 100}%` }}
                      />
                    </span>
                    <span className="w-16 shrink-0 text-right text-[10px] text-green-800">
                      {formatINR(row.revenue)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Coupon usage">
            {usedCoupons.length === 0 ? (
              <p className="py-8 text-center text-[11px] text-muted">
                No coupons redeemed yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {usedCoupons.map((coupon) => (
                  <li
                    key={coupon.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <span className="font-mono text-[11px] text-green-900">
                      {coupon.code}
                    </span>
                    <span className="text-[10px] text-muted">
                      {coupon.usedCount}
                      {coupon.usageLimit > 0 ? ` / ${coupon.usageLimit}` : ""} used
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <Panel title="Best sellers" description="By units sold">
          {stats.topProducts.length === 0 ? (
            <p className="py-8 text-center text-[11px] text-muted">
              No sales yet.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {stats.topProducts.map(({ product, units, revenue }) => (
                <li key={product.id} className="flex items-center gap-3">
                  <span className="min-w-0 flex-1 truncate text-[11px] text-green-900">
                    {product.title}
                  </span>
                  <span className="shrink-0 text-[10px] text-muted">{units} sold</span>
                  <span className="w-20 shrink-0 text-right text-[11px] text-green-800">
                    {formatINR(revenue)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </AdminBody>
    </>
  );
}
