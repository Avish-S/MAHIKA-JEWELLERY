"use client";

import { Container } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/types";
import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import * as React from "react";

/**
 * Desktop navigation. Items and their children come from the CMS `navigation`
 * document, so the owner can add, rename, reorder or hide any of them.
 */
export function NavBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  const [openId, setOpenId] = React.useState<string | null>(null);
  const closeTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  // A small close delay keeps the menu open while the pointer travels from the
  // trigger down into the panel.
  const open = (id: string) => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    setOpenId(id);
  };
  const scheduleClose = () => {
    if (closeTimer.current) clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => setOpenId(null), 140);
  };

  // Close the dropdown when the route changes. Adjusting state during render on
  // a changed value is React's documented pattern for this — an effect would
  // paint the stale open menu for a frame first.
  const [lastPath, setLastPath] = React.useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpenId(null);
  }

  React.useEffect(
    () => () => {
      if (closeTimer.current) clearTimeout(closeTimer.current);
    },
    [],
  );

  return (
    <div className="hidden border-b border-green-950/40 bg-green-800 lg:block">
      <Container>
        <nav aria-label="Main">
          <ul className="flex items-center justify-center">
            {items.map((item) => {
              const hasChildren = Boolean(item.children?.length);
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(item.href));

              return (
                <li
                  key={item.id}
                  className="relative"
                  onMouseEnter={() => hasChildren && open(item.id)}
                  onMouseLeave={scheduleClose}
                >
                  <Link
                    href={item.href}
                    aria-haspopup={hasChildren || undefined}
                    aria-expanded={hasChildren ? openId === item.id : undefined}
                    onFocus={() => hasChildren && open(item.id)}
                    className={cn(
                      "flex items-center gap-1 px-4 py-3.5 text-[11px] font-medium uppercase tracking-luxe",
                      "transition-colors duration-200",
                      isActive
                        ? "text-gold-400"
                        : "text-beige-200 hover:text-gold-400",
                    )}
                  >
                    {item.label}
                    {hasChildren && (
                      <ChevronDown
                        className={cn(
                          "h-3 w-3 transition-transform duration-200",
                          openId === item.id && "rotate-180",
                        )}
                        aria-hidden
                      />
                    )}
                  </Link>

                  {hasChildren && openId === item.id && (
                    <div
                      className="absolute left-1/2 top-full z-50 -translate-x-1/2 pt-0"
                      onMouseEnter={() => open(item.id)}
                      onMouseLeave={scheduleClose}
                    >
                      <ul className="min-w-52 border border-line bg-beige-50 py-1.5 shadow-pop animate-fade-in">
                        {item.children!.map((child) => (
                          <li key={child.id}>
                            <Link
                              href={child.href}
                              className="block px-4 py-2 text-[11px] tracking-wide text-green-900 transition-colors hover:bg-beige-200 hover:text-green-700"
                            >
                              {child.label}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </Container>
    </div>
  );
}
