import { deleteCouponAction } from "@/app/actions/admin";
import { AdminBody, AdminHeader, Panel } from "@/components/admin/shell";
import { CouponForm } from "@/components/admin/coupon-form";
import { Badge } from "@/components/ui/primitives";
import { formatDate, formatINR } from "@/lib/utils";
import { getCategories } from "@/services/catalog";
import { db } from "@/services/db";
import type { Coupon } from "@/types";
import { Trash2 } from "lucide-react";

export const metadata = { title: "Coupons" };

export default async function AdminCouponsPage() {
  const [coupons, categories] = await Promise.all([
    db.list<Coupon>("coupons"),
    getCategories(true),
  ]);

  const sorted = [...coupons].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  // Server Component: this runs once per request, so reading the clock here is
  // deterministic for the response. The purity rule can't distinguish server
  // components from client ones.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  return (
    <>
      <AdminHeader
        title="Coupons"
        description="Discount codes, campaigns and usage limits."
      />

      <AdminBody className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_380px]">
        <div className="flex flex-col gap-4">
          {sorted.length === 0 && (
            <Panel>
              <p className="py-8 text-center text-[11px] text-muted">
                No coupons yet. Create one on the right.
              </p>
            </Panel>
          )}

          {sorted.map((coupon) => {
            const expired = new Date(coupon.expiresAt).getTime() < now;
            const exhausted =
              coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit;

            return (
              <Panel
                key={coupon.id}
                title={coupon.code}
                description={coupon.description}
                actions={
                  <div className="flex items-center gap-2">
                    {expired ? (
                      <Badge tone="outline">Expired</Badge>
                    ) : exhausted ? (
                      <Badge tone="outline">Fully redeemed</Badge>
                    ) : coupon.active ? (
                      <Badge tone="green">Active</Badge>
                    ) : (
                      <Badge tone="neutral">Paused</Badge>
                    )}
                    <form action={deleteCouponAction}>
                      <input type="hidden" name="id" value={coupon.id} />
                      <button
                        type="submit"
                        aria-label={`Delete ${coupon.code}`}
                        className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                      </button>
                    </form>
                  </div>
                }
              >
                <dl className="mb-3 grid grid-cols-2 gap-x-4 gap-y-1.5 text-[10px] sm:grid-cols-4">
                  <Stat
                    label="Discount"
                    value={
                      coupon.type === "percent"
                        ? `${coupon.value}%${coupon.maxDiscount ? ` (max ${formatINR(coupon.maxDiscount)})` : ""}`
                        : formatINR(coupon.value)
                    }
                  />
                  <Stat label="Min order" value={formatINR(coupon.minOrderValue)} />
                  <Stat
                    label="Used"
                    value={`${coupon.usedCount}${coupon.usageLimit ? ` / ${coupon.usageLimit}` : ""}`}
                  />
                  <Stat label="Expires" value={formatDate(coupon.expiresAt)} />
                </dl>

                <CouponForm coupon={coupon} categories={categories} />
              </Panel>
            );
          })}
        </div>

        <Panel title="New coupon">
          <CouponForm categories={categories} />
        </Panel>
      </AdminBody>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="uppercase tracking-luxe text-muted">{label}</dt>
      <dd className="mt-0.5 text-green-900">{value}</dd>
    </div>
  );
}
