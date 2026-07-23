"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowDown, ArrowUp, ImageOff, Plus, X } from "lucide-react";
import * as React from "react";

/**
 * Ordered image URL list with live previews.
 *
 * URLs rather than an upload widget: images come from the Media Library (or any
 * CDN), and keeping this a plain list of strings means the same control works
 * whether storage is Supabase or something else later.
 */
export function ImageListInput({
  name,
  value,
  onChange,
}: {
  name: string;
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = React.useState("");

  function add() {
    const url = draft.trim();
    if (!url) return;
    onChange([...value, url]);
    setDraft("");
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= value.length) return;
    const next = [...value];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return (
    <div className="flex flex-col gap-3">
      {/* The action reads these; the visible inputs above are just the editor. */}
      {value.map((url) => (
        <input key={url} type="hidden" name={name} value={url} />
      ))}

      {value.length > 0 && (
        <ul className="flex flex-col gap-2">
          {value.map((url, i) => (
            <li
              key={`${url}-${i}`}
              className="flex items-center gap-2 border border-line bg-beige-100 p-2"
            >
              <span className="relative h-11 w-11 shrink-0 overflow-hidden bg-beige-300">
                {/* next/image would reject an unconfigured host; a plain img
                    keeps the preview working for any URL the owner pastes. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={url}
                  alt=""
                  className="h-full w-full object-cover"
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />
              </span>

              <span className="min-w-0 flex-1">
                <span className="block truncate text-[10px] text-ink-soft">{url}</span>
                {i === 0 && (
                  <span className="text-[9px] uppercase tracking-luxe text-gold-600">
                    Primary
                  </span>
                )}
              </span>

              <span className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => move(i, -1)}
                  disabled={i === 0}
                  aria-label="Move image up"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700 disabled:opacity-30"
                >
                  <ArrowUp className="h-3 w-3" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => move(i, 1)}
                  disabled={i === value.length - 1}
                  aria-label="Move image down"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-green-800 transition-colors hover:border-green-700 disabled:opacity-30"
                >
                  <ArrowDown className="h-3 w-3" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(value.filter((_, j) => j !== i))}
                  aria-label="Remove image"
                  className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
                >
                  <X className="h-3 w-3" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}

      {value.length === 0 && (
        <p className="flex items-center justify-center gap-2 border border-dashed border-line py-6 text-[10px] text-muted">
          <ImageOff className="h-3.5 w-3.5" aria-hidden />
          No images yet
        </p>
      )}

      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Paste an image URL"
          aria-label="Image URL"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // Enter inside a nested field would submit the product form.
              e.preventDefault();
              add();
            }
          }}
        />
        <Button type="button" variant="outline" size="md" onClick={add}>
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add
        </Button>
      </div>
    </div>
  );
}
