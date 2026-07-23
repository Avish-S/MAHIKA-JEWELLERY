import { cn } from "@/lib/utils";
import * as React from "react";

/** Page chrome shared by every admin screen. */
export function AdminHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-beige-100/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 pl-14 lg:pl-5">
        <div>
          <h1 className="text-xl text-green-900">{title}</h1>
          {description && (
            <p className="mt-0.5 text-[11px] text-muted">{description}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}

export function AdminBody({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("flex-1 p-5", className)}>{children}</div>;
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("border border-line bg-beige-50", className)}>
      {(title || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
          <div>
            {title && (
              <h2 className="text-[11px] font-semibold uppercase tracking-luxe text-green-900">
                {title}
              </h2>
            )}
            {description && (
              <p className="mt-0.5 text-[10px] text-muted">{description}</p>
            )}
          </div>
          {actions}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: React.ComponentType<{ className?: string }>;
  tone?: "default" | "warning" | "success";
}) {
  return (
    <div className="flex items-start justify-between gap-3 border border-line bg-beige-50 p-4">
      <div className="min-w-0">
        <p className="text-[9px] font-semibold uppercase tracking-luxe text-muted">
          {label}
        </p>
        <p
          className={cn(
            "mt-1.5 font-display text-2xl",
            tone === "warning"
              ? "text-[--color-warning]"
              : tone === "success"
                ? "text-green-600"
                : "text-green-900",
          )}
        >
          {value}
        </p>
        {hint && <p className="mt-0.5 text-[10px] text-muted">{hint}</p>}
      </div>
      {Icon && (
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-line bg-beige-100">
          <Icon className="h-3.5 w-3.5 text-green-700" />
        </span>
      )}
    </div>
  );
}

/** Consistent table shell — admin has a lot of tables. */
export function DataTable({
  head,
  children,
  empty,
}: {
  head: React.ReactNode;
  children: React.ReactNode;
  empty?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] border-collapse text-xs">
        <thead>
          <tr className="border-b border-line text-left">{head}</tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && (
        <p className="px-4 py-12 text-center text-xs text-muted">
          Nothing here yet.
        </p>
      )}
    </div>
  );
}

export function Th({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <th
      scope="col"
      className={cn(
        "px-3 py-2.5 text-[9px] font-semibold uppercase tracking-luxe text-muted",
        className,
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <td className={cn("px-3 py-2.5 align-middle text-green-900", className)}>
      {children}
    </td>
  );
}
