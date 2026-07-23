"use client";

import { SearchBox } from "./search-box";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types";
import { ChevronDown, Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

/** Off-canvas navigation for tablet and mobile (Spec Doc 2A §Responsive). */
export function MobileNav({
  items,
  brand,
}: {
  items: NavItem[];
  brand: string;
}) {
  const [open, setOpen] = React.useState(false);
  const [expanded, setExpanded] = React.useState<string | null>(null);
  const pathname = usePathname();

  // Close the drawer on navigation — adjusted during render rather than in an
  // effect, so the drawer never paints open over the new page.
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  // Lock body scroll while the drawer is open, and restore it on close.
  React.useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onEscape = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onEscape);

    return () => {
      document.body.style.overflow = previous;
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        className="flex h-9 w-9 cursor-pointer items-center justify-center text-green-800 transition-colors hover:text-green-600 lg:hidden"
      >
        <Menu className="h-5 w-5" strokeWidth={1.5} />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close menu"
            tabIndex={-1}
            onClick={() => setOpen(false)}
            className="absolute inset-0 cursor-default bg-green-950/50 animate-fade-in"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Navigation"
            className="absolute left-0 top-0 flex h-full w-[86%] max-w-sm flex-col bg-beige-100 shadow-pop"
          >
            <div className="flex items-center justify-between border-b border-line px-4 py-3.5">
              <span className="font-display text-lg tracking-luxe-wide text-green-800">
                {brand.split(" ")[0].toUpperCase()}
              </span>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close menu"
                className="cursor-pointer text-green-800 transition-colors hover:text-green-600"
              >
                <X className="h-5 w-5" strokeWidth={1.5} />
              </button>
            </div>

            <div className="border-b border-line p-4">
              <SearchBox />
            </div>

            <nav aria-label="Main" className="flex-1 overflow-y-auto py-2">
              <ul>
                {items.map((item) => {
                  const hasChildren = Boolean(item.children?.length);
                  const isOpen = expanded === item.id;

                  return (
                    <li key={item.id} className="border-b border-line/60">
                      <div className="flex items-center">
                        <Link
                          href={item.href}
                          className={cn(
                            "flex-1 px-4 py-3 text-xs font-medium uppercase tracking-luxe transition-colors",
                            pathname === item.href
                              ? "text-gold-600"
                              : "text-green-900",
                          )}
                        >
                          {item.label}
                        </Link>
                        {hasChildren && (
                          <button
                            type="button"
                            aria-label={`${isOpen ? "Collapse" : "Expand"} ${item.label}`}
                            aria-expanded={isOpen}
                            onClick={() => setExpanded(isOpen ? null : item.id)}
                            className="cursor-pointer px-4 py-3 text-green-800"
                          >
                            <ChevronDown
                              className={cn(
                                "h-4 w-4 transition-transform duration-200",
                                isOpen && "rotate-180",
                              )}
                            />
                          </button>
                        )}
                      </div>

                      {hasChildren && isOpen && (
                        <ul className="bg-beige-200/60 pb-1">
                          {item.children!.map((child) => (
                            <li key={child.id}>
                              <Link
                                href={child.href}
                                className="block py-2 pl-8 pr-4 text-xs tracking-wide text-green-800 transition-colors hover:text-green-600"
                              >
                                {child.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>
        </div>
      )}
    </>
  );
}
