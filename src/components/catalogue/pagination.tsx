"use client";

import { cn } from "@/lib/utils";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import Link from "next/link";

/** Windowed pagination — always shows first/last with an ellipsis gap. */
function pageWindow(current: number, total: number): (number | "…")[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);

  const pages = new Set<number>([1, total, current]);
  if (current - 1 > 1) pages.add(current - 1);
  if (current + 1 < total) pages.add(current + 1);
  if (current <= 3) [2, 3, 4].forEach((p) => p < total && pages.add(p));
  if (current >= total - 2)
    [total - 3, total - 2, total - 1].forEach((p) => p > 1 && pages.add(p));

  const sorted = [...pages].sort((a, b) => a - b);
  const out: (number | "…")[] = [];

  sorted.forEach((page, i) => {
    if (i > 0 && page - sorted[i - 1] > 1) out.push("…");
    out.push(page);
  });

  return out;
}

export function Pagination({
  page,
  totalPages,
}: {
  page: number;
  totalPages: number;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  if (totalPages <= 1) return null;

  const href = (p: number) => {
    const next = new URLSearchParams(searchParams.toString());
    if (p === 1) next.delete("page");
    else next.set("page", String(p));
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  };

  const items = pageWindow(page, totalPages);

  const arrow =
    "flex h-8 w-8 items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700 hover:bg-green-800 hover:text-beige-100";

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1.5 pt-8">
      {page > 1 ? (
        <Link href={href(page - 1)} aria-label="Previous page" className={arrow} scroll={false}>
          <ChevronLeft className="h-3.5 w-3.5" aria-hidden />
        </Link>
      ) : (
        <span aria-hidden className={cn(arrow, "pointer-events-none opacity-35")}>
          <ChevronLeft className="h-3.5 w-3.5" />
        </span>
      )}

      {items.map((item, i) =>
        item === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-[11px] text-muted" aria-hidden>
            …
          </span>
        ) : (
          <Link
            key={item}
            href={href(item)}
            scroll={false}
            aria-label={`Page ${item}`}
            aria-current={item === page ? "page" : undefined}
            className={cn(
              "flex h-8 min-w-8 items-center justify-center rounded-[2px] border px-2 text-[11px] transition-colors",
              item === page
                ? "border-green-800 bg-green-800 text-beige-100"
                : "border-line text-green-800 hover:border-green-700",
            )}
          >
            {item}
          </Link>
        ),
      )}

      {page < totalPages ? (
        <Link href={href(page + 1)} aria-label="Next page" className={arrow} scroll={false}>
          <ChevronRight className="h-3.5 w-3.5" aria-hidden />
        </Link>
      ) : (
        <span aria-hidden className={cn(arrow, "pointer-events-none opacity-35")}>
          <ChevronRight className="h-3.5 w-3.5" />
        </span>
      )}
    </nav>
  );
}
