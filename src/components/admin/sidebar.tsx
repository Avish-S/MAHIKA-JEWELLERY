"use client";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { cn } from "@/lib/utils";
import type { User } from "@/types";
import {
  BarChart3,
  ClipboardList,
  ExternalLink,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  LayoutTemplate,
  ListFilter,
  Menu,
  Package,
  Settings,
  ShoppingCart,
  Star,
  Tag,
  Undo2,
  Users,
  Warehouse,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

const NAV = [
  {
    heading: "Overview",
    items: [
      { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
      { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
    ],
  },
  {
    heading: "Catalogue",
    items: [
      { href: "/admin/products", label: "Products", icon: Package },
      { href: "/admin/categories", label: "Categories", icon: Tag },
      { href: "/admin/filters", label: "Dynamic Filters", icon: ListFilter },
      { href: "/admin/reviews", label: "Reviews", icon: Star },
    ],
  },
  {
    heading: "Operations",
    items: [
      { href: "/admin/warehouses", label: "Warehouses", icon: Warehouse },
      { href: "/admin/inventory", label: "Inventory Log", icon: ClipboardList },
    ],
  },
  {
    heading: "Sales",
    items: [
      { href: "/admin/orders", label: "Orders", icon: ShoppingCart },
      { href: "/admin/returns", label: "Returns", icon: Undo2 },
      { href: "/admin/customers", label: "Customers", icon: Users },
      { href: "/admin/coupons", label: "Coupons", icon: Tag },
      { href: "/admin/inbox", label: "Inbox", icon: Inbox },
    ],
  },
  {
    heading: "Storefront",
    items: [
      { href: "/admin/homepage", label: "Homepage Builder", icon: LayoutTemplate },
      { href: "/admin/navigation", label: "Navigation & Footer", icon: Menu },
      { href: "/admin/media", label: "Media Library", icon: ImageIcon },
      { href: "/admin/settings", label: "Settings", icon: Settings },
    ],
  },
];

export function AdminSidebar({ brand, user }: { brand: string; user: User }) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  // Close the mobile drawer on navigation, adjusted during render.
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const content = (
    <div className="flex h-full flex-col bg-green-900 text-beige-200">
      <div className="flex items-center justify-between border-b border-beige-300/12 px-5 py-4">
        <Link href="/admin" className="flex flex-col">
          <span className="font-display text-lg tracking-luxe-wide text-beige-100">
            {brand.split(" ")[0].toUpperCase()}
          </span>
          <span className="text-[8px] uppercase tracking-luxe-wide text-gold-400">
            Admin Console
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close menu"
          className="cursor-pointer text-beige-200 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <nav aria-label="Admin" className="flex-1 overflow-y-auto py-3">
        {NAV.map((group) => (
          <div key={group.heading} className="mb-1">
            <p className="px-5 py-2 text-[8px] font-semibold uppercase tracking-luxe-wide text-beige-300/35">
              {group.heading}
            </p>
            <ul>
              {group.items.map((item) => {
                const active = item.exact
                  ? pathname === item.href
                  : pathname.startsWith(item.href);

                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-2.5 border-l-2 px-5 py-2 text-[11px] transition-colors",
                        active
                          ? "border-gold-500 bg-green-800 text-gold-400"
                          : "border-transparent text-beige-200/70 hover:bg-green-800/50 hover:text-beige-100",
                      )}
                    >
                      <item.icon className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden />
                      {item.label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-beige-300/12 p-4">
        <div className="mb-3 flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gold-500 text-[10px] font-semibold uppercase text-green-950">
            {user.name.slice(0, 1)}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[11px] text-beige-100">
              {user.name}
            </span>
            <span className="block text-[9px] uppercase tracking-luxe text-gold-400/70">
              {user.role}
            </span>
          </span>
        </div>

        <div className="flex flex-col gap-1">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 px-1 py-1.5 text-[10px] text-beige-200/60 transition-colors hover:text-gold-400"
          >
            <ExternalLink className="h-3 w-3" aria-hidden />
            View storefront
          </Link>
          <SignOutButton className="flex w-full items-center gap-2 px-1 py-1.5 text-[10px] text-beige-200/60 transition-colors hover:text-[--color-danger]">
            Sign out
          </SignOutButton>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile trigger lives in the page header bar */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open admin menu"
        className="fixed left-3 top-3 z-30 flex h-9 w-9 cursor-pointer items-center justify-center rounded-[2px] bg-green-900 text-beige-200 lg:hidden"
      >
        <Menu className="h-4 w-4" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close menu"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 cursor-default bg-green-950/60 animate-fade-in"
          />
          <div className="absolute inset-y-0 left-0 w-64 shadow-pop">{content}</div>
        </div>
      )}

      <aside className="sticky top-0 hidden h-dvh w-56 shrink-0 lg:block">
        {content}
      </aside>
    </>
  );
}
