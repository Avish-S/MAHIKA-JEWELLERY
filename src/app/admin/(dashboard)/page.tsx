import { AdminBody, AdminHeader, Panel, StatCard } from "@/components/admin/shell";
import { RevenueChart } from "@/components/admin/revenue-chart";
import { Badge } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/utils";
import { getDashboardStats } from "@/services/analytics";
import { activeBackend } from "@/services/db";
import {
  AlertTriangle,
  IndianRupee,
  Package,
  ShoppingCart,
  Star,
  TrendingUp,
  Undo2,
} from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  const stats = await getDashboardStats();

  return (
    <>
      <AdminHeader
        title="Dashboard"
        description="Revenue, orders and stock at a glance."
      />

      <AdminBody className="flex flex-col gap-5">
        {activeBackend === "local" && (
          <p className="flex items-start gap-2 border border-gold-500/30 bg-gold-500/8 px-4 py-3 text-[11px] leading-relaxed text-green-900">
            <AlertTriangle className="mt-px h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden />
            <span>
              Running on the <strong>local data backend</strong> — edits persist to{" "}
              <code className="font-mono text-[10px]">.data/db.json</code>. Add your
              Supabase keys to <code className="font-mono text-[10px]">.env.local</code>{" "}
              to switch to Supabase. Everything you configure here works the same
              either way.
            </span>
          </p>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard
            label="Total Revenue"
            value={formatINR(stats.revenue)}
            hint={`${stats.orderCount} paid order${stats.orderCount === 1 ? "" : "s"}`}
            icon={IndianRupee}
          />
          <StatCard
            label="This Month"
            value={formatINR(stats.revenueThisMonth)}
            hint={`${stats.ordersThisMonth} order${stats.ordersThisMonth === 1 ? "" : "s"}`}
            icon={TrendingUp}
          />
          <StatCard
            label="Average Order"
            value={formatINR(stats.averageOrderValue)}
            hint="Across all paid orders"
            icon={ShoppingCart}
          />
          <StatCard
            label="Needs Attention"
            value={String(stats.pendingOrders + stats.openReturns)}
            hint={`${stats.pendingOrders} to ship · ${stats.openReturns} returns`}
            icon={Package}
            tone={stats.pendingOrders + stats.openReturns > 0 ? "warning" : "default"}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
          <Panel title="Revenue — last 6 months">
            <RevenueChart data={stats.monthly} />
          </Panel>

          <Panel title="Top sellers" description="By units sold">
            {stats.topProducts.length === 0 ? (
              <p className="py-8 text-center text-[11px] text-muted">
                No sales yet. Once orders come in, your best performers appear here.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {stats.topProducts.map(({ product, units, revenue }) => (
                  <li key={product.id} className="flex items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="block truncate text-[11px] text-green-900 transition-colors hover:text-green-600"
                      >
                        {product.title}
                      </Link>
                      <span className="text-[10px] text-muted">{units} sold</span>
                    </span>
                    <span className="shrink-0 text-[11px] text-green-800">
                      {formatINR(revenue)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Panel
            title="Low stock"
            description="At or below the product's threshold"
            actions={
              stats.outOfStock > 0 ? (
                <Badge tone="danger">{stats.outOfStock} out of stock</Badge>
              ) : null
            }
          >
            {stats.lowStock.length === 0 ? (
              <p className="py-8 text-center text-[11px] text-muted">
                Every product is comfortably in stock.
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {stats.lowStock.map((product) => (
                  <li
                    key={product.id}
                    className="flex items-center justify-between gap-3"
                  >
                    <Link
                      href={`/admin/products/${product.id}`}
                      className="min-w-0 flex-1 truncate text-[11px] text-green-900 transition-colors hover:text-green-600"
                    >
                      {product.title}
                    </Link>
                    <span className="shrink-0 text-[11px] text-[--color-warning]">
                      {product.stock} left
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Recent orders">
            {stats.recentOrders.length === 0 ? (
              <p className="py-8 text-center text-[11px] text-muted">
                No orders yet.
              </p>
            ) : (
              <ul className="flex flex-col gap-2.5">
                {stats.recentOrders.map((order) => (
                  <li key={order.id} className="flex items-center gap-3">
                    <span className="min-w-0 flex-1">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="block truncate font-mono text-[11px] text-green-900 transition-colors hover:text-green-600"
                      >
                        {order.orderNumber}
                      </Link>
                      <span className="text-[10px] text-muted">
                        {formatDate(order.createdAt)} · {order.email}
                      </span>
                    </span>
                    <span className="shrink-0 text-[11px] text-green-800">
                      {formatINR(order.totals.total)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <QuickLink
            href="/admin/reviews"
            icon={Star}
            label="Reviews awaiting approval"
            count={stats.pendingReviews}
          />
          <QuickLink
            href="/admin/returns"
            icon={Undo2}
            label="Open return requests"
            count={stats.openReturns}
          />
          <QuickLink
            href="/admin/orders"
            icon={ShoppingCart}
            label="Orders to fulfil"
            count={stats.pendingOrders}
          />
        </div>
      </AdminBody>
    </>
  );
}

function QuickLink({
  href,
  icon: Icon,
  label,
  count,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  count: number;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 border border-line bg-beige-50 p-4 transition-all hover:border-gold-500/50 hover:shadow-card"
    >
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-beige-100">
        <Icon className="h-3.5 w-3.5 text-green-700" />
      </span>
      <span className="min-w-0 flex-1 text-[11px] text-green-900">{label}</span>
      <span
        className={`shrink-0 font-display text-lg ${
          count > 0 ? "text-gold-600" : "text-muted"
        }`}
      >
        {count}
      </span>
    </Link>
  );
}
