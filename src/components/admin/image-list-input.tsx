"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowDown, ArrowUp, ImageOff, Loader2, Plus, Upload, X } from "lucide-react";
import * as React from "react";

/**
 * Ordered image list with live previews. Images can be added two ways:
 *
 *  - **Upload from device** — files are sent to `/api/admin/media`, stored in
 *    Supabase Storage, and the returned public URL is appended.
 *  - **Paste a URL** — for images already hosted anywhere (Media Library, a CDN).
 *
 * Either way the stored value is just an ordered list of URL strings, so the
 * product form and storefront treat every image identically.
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
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState("");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  function addUrl() {
    const url = draft.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) {
      setError("Enter a valid http(s) image URL, or use Upload instead.");
      return;
    }
    setError("");
    onChange([...value, url]);
    setDraft("");
  }

  async function uploadFiles(files: FileList) {
    setError("");
    setUploading(true);

    const added: string[] = [];
    try {
      // Sequential keeps ordering deterministic and error messages clear.
      for (const file of Array.from(files)) {
        const form = new FormData();
        form.append("file", file);

        const res = await fetch("/api/admin/media", { method: "POST", body: form });
        const data = (await res.json().catch(() => ({}))) as {
          item?: { url: string };
          message?: string;
        };

        if (!res.ok || !data.item?.url) {
          throw new Error(data.message ?? `Upload failed for ${file.name}.`);
        }
        added.push(data.item.url);
      }

      if (added.length) onChange([...value, ...added]);
    } catch (err) {
      setError((err as Error).message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      // Reset so re-selecting the same file fires onChange again.
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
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
      {/* The action reads these; the visible controls below are just the editor. */}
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
                    keeps the preview working for any URL. */}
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

      {error && (
        <p role="alert" className="text-[10px] text-[--color-danger]">
          {error}
        </p>
      )}

      {/* Upload from device */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files?.length) void uploadFiles(e.target.files);
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="md"
        onClick={() => fileInputRef.current?.click()}
        disabled={uploading}
        className="justify-center"
      >
        {uploading ? (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            Uploading…
          </>
        ) : (
          <>
            <Upload className="h-3.5 w-3.5" aria-hidden />
            Upload from device
          </>
        )}
      </Button>

      <div className="flex items-center gap-3 text-[9px] uppercase tracking-luxe text-muted">
        <span className="h-px flex-1 bg-line" />
        or paste a URL
        <span className="h-px flex-1 bg-line" />
      </div>

      {/* Add by URL */}
      <div className="flex gap-2">
        <Input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="https://…/image.jpg"
          aria-label="Image URL"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              // Enter inside a nested field would submit the product form.
              e.preventDefault();
              addUrl();
            }
          }}
        />
        <Button type="button" variant="outline" size="md" onClick={addUrl}>
          <Plus className="h-3.5 w-3.5" aria-hidden />
          Add
        </Button>
      </div>
    </div>
  );
}
