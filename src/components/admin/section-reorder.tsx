"use client";

import { reorderSectionsAction } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  GripVertical,
  Pencil,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import * as React from "react";

interface Item {
  id: string;
  name: string;
  type: string;
  visible: boolean;
}

/**
 * Homepage section list with drag-and-drop reordering.
 *
 * Uses the native HTML drag-and-drop API — no dependency for what is a dozen
 * rows. Up/down buttons are kept alongside it because drag is unusable with a
 * keyboard or a screen reader, and this is the owner's primary tool.
 */
export function SectionReorder({
  sections,
  toggleAction,
  deleteAction,
}: {
  sections: Item[];
  toggleAction: (formData: FormData) => Promise<void>;
  deleteAction: (formData: FormData) => Promise<void>;
}) {
  const [items, setItems] = React.useState(sections);
  const [dragging, setDragging] = React.useState<string | null>(null);
  const [dirty, setDirty] = React.useState(false);

  // Re-sync after the server revalidates (a save, a toggle, a delete), adjusted
  // during render rather than in an effect.
  const [lastSections, setLastSections] = React.useState(sections);
  if (sections !== lastSections) {
    setLastSections(sections);
    setItems(sections);
    setDirty(false);
  }

  function reorder(from: number, to: number) {
    if (to < 0 || to >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(from, 1);
    next.splice(to, 0, moved);
    setItems(next);
    setDirty(true);
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="flex flex-col gap-1.5">
        {items.map((item, i) => (
          <li
            key={item.id}
            draggable
            onDragStart={() => setDragging(item.id)}
            onDragEnd={() => setDragging(null)}
            onDragOver={(e) => {
              e.preventDefault();
              if (!dragging || dragging === item.id) return;
              const from = items.findIndex((s) => s.id === dragging);
              if (from !== -1 && from !== i) reorder(from, i);
            }}
            className={cn(
              "flex items-center gap-2 border bg-beige-100 p-2 transition-all",
              dragging === item.id
                ? "border-gold-500 opacity-50"
                : "border-line hover:border-green-700/40",
              !item.visible && "opacity-60",
            )}
          >
            <GripVertical
              className="h-3.5 w-3.5 shrink-0 cursor-grab text-muted active:cursor-grabbing"
              aria-hidden
            />

            <span className="min-w-0 flex-1">
              <span className="block truncate text-[11px] text-green-900">
                {item.name}
              </span>
              <span className="block font-mono text-[9px] text-muted">
                {item.type}
              </span>
            </span>

            {!item.visible && (
              <span className="shrink-0 text-[8px] uppercase tracking-luxe text-muted">
                Hidden
              </span>
            )}

            <span className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => reorder(i, i - 1)}
                disabled={i === 0}
                aria-label={`Move ${item.name} up`}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700 disabled:opacity-30"
              >
                <ArrowUp className="h-3 w-3" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => reorder(i, i + 1)}
                disabled={i === items.length - 1}
                aria-label={`Move ${item.name} down`}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700 disabled:opacity-30"
              >
                <ArrowDown className="h-3 w-3" aria-hidden />
              </button>

              <Link
                href={`/admin/homepage/${item.id}`}
                aria-label={`Edit ${item.name}`}
                className="flex h-6 w-6 items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700"
              >
                <Pencil className="h-3 w-3" aria-hidden />
              </Link>

              <form action={toggleAction}>
                <input type="hidden" name="id" value={item.id} />
                <button
                  type="submit"
                  aria-label={item.visible ? `Hide ${item.name}` : `Show ${item.name}`}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700"
                >
                  {item.visible ? (
                    <Eye className="h-3 w-3" aria-hidden />
                  ) : (
                    <EyeOff className="h-3 w-3" aria-hidden />
                  )}
                </button>
              </form>

              <form action={deleteAction}>
                <input type="hidden" name="id" value={item.id} />
                <button
                  type="submit"
                  aria-label={`Delete ${item.name}`}
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
                >
                  <Trash2 className="h-3 w-3" aria-hidden />
                </button>
              </form>
            </span>
          </li>
        ))}
      </ul>

      {/* Reordering is only committed on save — dragging shouldn't fire a write
          per hover. */}
      {dirty && (
        <form
          action={reorderSectionsAction}
          className="flex items-center justify-between gap-3 border border-gold-500/40 bg-gold-500/8 p-2.5"
        >
          <input type="hidden" name="order" value={items.map((i) => i.id).join(",")} />
          <p className="text-[10px] text-green-900">You have unsaved ordering changes.</p>
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setItems(sections);
                setDirty(false);
              }}
            >
              Reset
            </Button>
            <Button type="submit" size="sm">
              Save Order
            </Button>
          </div>
        </form>
      )}
    </div>
  );
}
