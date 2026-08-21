"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ImageOff, Loader2, Upload, X } from "lucide-react";
import * as React from "react";

/**
 * Single-image input: upload from device (→ Supabase Storage) or paste a URL.
 *
 * The stored value is just the image URL string, so callers (hero slides, promo
 * tiles, etc.) treat every image the same regardless of how it was added. A live
 * preview shows the current image.
 */
export function ImageInput({
  value,
  onChange,
  alt = "",
}: {
  value: string;
  onChange: (url: string) => void;
  alt?: string;
}) {
  const [uploading, setUploading] = React.useState(false);
  const [error, setError] = React.useState("");
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  async function upload(file: File) {
    setError("");
    setUploading(true);
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await fetch("/api/admin/media", { method: "POST", body: form });
      const data = (await res.json().catch(() => ({}))) as {
        item?: { url: string };
        message?: string;
      };
      if (!res.ok || !data.item?.url) {
        throw new Error(data.message ?? "Upload failed.");
      }
      onChange(data.item.url);
    } catch (err) {
      setError((err as Error).message || "Upload failed. Please try again.");
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-start gap-3">
        {/* Preview */}
        <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden border border-line bg-beige-200">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={value}
              alt={alt}
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = "none";
              }}
            />
          ) : (
            <ImageOff className="h-4 w-4 text-muted" aria-hidden />
          )}
        </span>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,image/svg+xml"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void upload(f);
            }}
          />
          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading ? (
                <>
                  <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload className="h-3 w-3" aria-hidden />
                  Upload
                </>
              )}
            </Button>
            {value && (
              <button
                type="button"
                onClick={() => onChange("")}
                aria-label="Remove image"
                className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-[2px] border border-line text-muted transition-colors hover:border-[--color-danger] hover:text-[--color-danger]"
              >
                <X className="h-3 w-3" aria-hidden />
              </button>
            )}
          </div>

          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder="…or paste an image URL"
            aria-label="Image URL"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-[10px] text-[--color-danger]">
          {error}
        </p>
      )}
    </div>
  );
}
