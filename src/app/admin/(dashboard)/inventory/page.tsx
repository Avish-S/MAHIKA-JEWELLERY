import { AdminBody, AdminHeader, DataTable, Td, Th } from "@/components/admin/shell";
import { Badge } from "@/components/ui/primitives";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/utils";
import { getInventoryLogs } from "@/services/inventory";
import type { StockChangeReason } from "@/types";
import { Search } from "lucide-react";
import Link from "next/link";

export const metadata = { title: "Inventory Log" };

const REASON_LABEL: Record<StockChangeReason, string> = {
  manual: "Manual adjustment",
  product_edit: "Product edit",
  order: "Order placed",
  return: "Return restocked",
  restock: "Restock",
  cancellation: "Order cancelled",
};

const REASON_TONE: Record<StockChangeReason, "green" | "gold" | "neutral" | "danger" | "outline"> = {
  manual: "outline",
  product_edit: "outline",
  order: "danger",
  return: "green",
  restock: "green",
  cancellation: "gold",
};

const REASONS = Object.keys(REASON_LABEL) as StockChangeReason[];

export default async function AdminInventoryPage({
  searchParams,
}: PageProps<"/admin/inventory">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q : "";
  const reason =
    typeof params.reason === "string" ? params.reason : "all";
  const productId =
    typeof params.productId === "string" ? params.productId : undefined;

  const logs = await getInventoryLogs({
    search: q,
    reason: reason as StockChangeReason | "all",
    productId,
    limit: 500,
  });

  const added = logs.reduce((n, l) => (l.change > 0 ? n + l.change : n), 0);
  const removed = logs.reduce((n, l) => (l.change < 0 ? n + l.change : n), 0);

  return (
    <>
      <AdminHeader
        title="Inventory Log"
        description={`${logs.length} movement${logs.length === 1 ? "" : "s"} · ${added > 0 ? `+${added}` : "0"} in, ${removed} out`}
      />

      <AdminBody className="flex flex-col gap-4">
        <form className="flex flex-wrap items-center gap-2">
          {productId && (
            <input type="hidden" name="productId" value={productId} />
          )}

          <div className="relative">
            <Search
              className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted"
              aria-hidden
            />
            <input
              name="q"
              defaultValue={q}
              placeholder="Product, note or user"
              aria-label="Search inventory log"
              className="w-64 rounded-[2px] border border-line bg-beige-50 py-2 pl-7 pr-2 text-[11px] text-green-900 outline-none focus:border-green-700"
            />
          </div>

          <select
            name="reason"
            defaultValue={reason}
            aria-label="Filter by reason"
            className="cursor-pointer rounded-[2px] border border-line bg-beige-50 px-2 py-2 text-[11px] text-green-900 outline-none focus:border-green-700"
          >
            <option value="all">All reasons</option>
            {REASONS.map((r) => (
              <option key={r} value={r}>
                {REASON_LABEL[r]}
              </option>
            ))}
          </select>

          <Button type="submit" size="sm" variant="outline">
            Apply
          </Button>

          {(q || reason !== "all" || productId) && (
            <Button asChild size="sm" variant="ghost">
              <Link href="/admin/inventory">Clear</Link>
            </Button>
          )}
        </form>

        {productId && (
          <p className="text-[10px] text-muted">
            Filtered to a single product.{" "}
            <Link
              href="/admin/inventory"
              className="text-green-700 underline underline-offset-2"
            >
              Show all products
            </Link>
          </p>
        )}

        <div className="border border-line bg-beige-50">
          <DataTable
            empty={logs.length === 0}
            head={
              <>
                <Th>When</Th>
                <Th>Product</Th>
                <Th>Reason</Th>
                <Th className="text-center">Before</Th>
                <Th className="text-center">Change</Th>
                <Th className="text-center">After</Th>
                <Th>By</Th>
                <Th>Note</Th>
              </>
            }
          >
            {logs.map((log) => (
              <tr key={log.id} className="hover:bg-beige-100/60">
                <Td className="whitespace-nowrap text-[10px] text-muted">
                  {formatDate(log.at)}
                </Td>
                <Td>
                  <Link
                    href={`/admin/inventory?productId=${log.productId}`}
                    className="text-[11px] text-green-900 transition-colors hover:text-green-600"
                  >
                    {log.productTitle}
                  </Link>
                  {log.variantId && (
                    <span className="block text-[9px] text-muted">
                      Variant {log.variantId}
                    </span>
                  )}
                </Td>
                <Td>
                  <Badge tone={REASON_TONE[log.reason]}>
                    {REASON_LABEL[log.reason]}
                  </Badge>
                </Td>
                <Td className="text-center text-[11px] text-muted">
                  {log.previousStock}
                </Td>
                <Td
                  className={
                    log.change > 0
                      ? "text-center text-[11px] font-medium text-green-600"
                      : "text-center text-[11px] font-medium text-[--color-danger]"
                  }
                >
                  {log.change > 0 ? `+${log.change}` : log.change}
                </Td>
                <Td className="text-center text-[11px] font-medium">
                  {log.newStock}
                </Td>
                <Td className="text-[10px] text-muted">
                  {log.userName ?? (log.userId ? log.userId : "System")}
                </Td>
                <Td className="max-w-[220px] text-[10px] text-muted">
                  {log.note ?? "—"}
                </Td>
              </tr>
            ))}
          </DataTable>
        </div>
      </AdminBody>
    </>
  );
}
