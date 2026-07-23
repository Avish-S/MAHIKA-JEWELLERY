"use client";

import { SORT_LABELS } from "@/lib/product-query";
import { cn } from "@/lib/utils";
import type { ProductSort } from "@/types";
import { LayoutGrid, List } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export function Toolbar({
  total,
  page,
  perPage,
  view,
}: {
  total: number;
  page: number;
  perPage: number;
  view: "grid" | "list";
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const sort = (searchParams.get("sort") ?? "newest") as ProductSort;

  function update(key: string, value: string) {
    const next = new URLSearchParams(searchParams.toString());
    next.set(key, value);
    if (key === "sort") next.delete("page");
    router.push(`${pathname}?${next.toString()}`, { scroll: false });
  }

  const from = total === 0 ? 0 : (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, total);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3">
      <p className="text-[10px] uppercase tracking-luxe text-muted" aria-live="polite">
        {total === 0 ? (
          "No products found"
        ) : (
          <>
            Showing {from}–{to} of {total} product{total === 1 ? "" : "s"}
          </>
        )}
      </p>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2">
          <label
            htmlFor="sort-select"
            className="text-[10px] uppercase tracking-luxe text-muted"
          >
            Sort by:
          </label>
          <select
            id="sort-select"
            value={sort}
            onChange={(e) => update("sort", e.target.value)}
            className="cursor-pointer rounded-[2px] border border-line bg-beige-50 py-1.5 pl-2 pr-6 text-[11px] text-green-900 outline-none transition-colors focus:border-green-700"
          >
            {Object.entries(SORT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>

        <div className="hidden items-center gap-2 sm:flex">
          <span className="text-[10px] uppercase tracking-luxe text-muted">
            View:
          </span>
          <div className="flex items-center gap-1" role="group" aria-label="View mode">
            {(
              [
                { mode: "grid", icon: LayoutGrid, label: "Grid view" },
                { mode: "list", icon: List, label: "List view" },
              ] as const
            ).map(({ mode, icon: Icon, label }) => (
              <button
                key={mode}
                type="button"
                onClick={() => update("view", mode)}
                aria-label={label}
                aria-pressed={view === mode}
                className={cn(
                  "flex h-7 w-7 cursor-pointer items-center justify-center rounded-[2px] border transition-colors",
                  view === mode
                    ? "border-green-800 bg-green-800 text-beige-100"
                    : "border-line text-green-800 hover:border-green-700",
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
