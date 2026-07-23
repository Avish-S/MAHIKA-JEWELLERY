"use client";

import { useStore } from "@/components/providers/store";
import { cn } from "@/lib/utils";
import { Heart, Repeat2, ShoppingBag, User } from "lucide-react";
import Link from "next/link";
import * as React from "react";

/**
 * Wishlist / compare / account / cart. Counts come from client state, so they
 * are only rendered once hydrated — otherwise the server HTML (0) and the
 * client's first paint disagree and React throws a hydration mismatch.
 */
export function HeaderActions() {
  const { cartCount, wishlist, compare, ready } = useStore();

  const actions = [
    {
      href: "/wishlist",
      label: "Wishlist",
      icon: Heart,
      count: wishlist.length,
    },
    {
      href: "/compare",
      label: "Compare",
      icon: Repeat2,
      count: compare.length,
    },
    { href: "/account", label: "Account", icon: User, count: 0 },
    { href: "/cart", label: "Cart", icon: ShoppingBag, count: cartCount, always: true },
  ];

  return (
    <nav aria-label="Account" className="flex items-center justify-end gap-1 sm:gap-3">
      {actions.map(({ href, label, icon: Icon, count, always }) => (
        <Link
          key={href}
          href={href}
          className={cn(
            "group relative flex flex-col items-center gap-1 rounded-[2px] px-2 py-1",
            "transition-colors hover:text-green-600",
            "text-green-800",
          )}
        >
          <span className="relative">
            <Icon
              className="h-4.5 w-4.5 transition-transform duration-300 group-hover:-translate-y-0.5"
              strokeWidth={1.5}
              aria-hidden
            />
            {ready && (count > 0 || always) && (
              <span
                className={cn(
                  "absolute -right-2 -top-1.5 flex h-3.5 min-w-3.5 items-center justify-center",
                  "rounded-full px-1 text-[8px] font-semibold leading-none",
                  count > 0
                    ? "bg-gold-500 text-green-950"
                    : "bg-green-800 text-beige-100",
                )}
                aria-hidden
              >
                {count}
              </span>
            )}
          </span>
          <span className="hidden text-[9px] uppercase tracking-luxe sm:block">
            {label}
          </span>
          <span className="sr-only">
            {label}
            {ready && count > 0 ? `, ${count} item${count === 1 ? "" : "s"}` : ""}
          </span>
        </Link>
      ))}
    </nav>
  );
}
