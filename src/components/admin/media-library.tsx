"use client";

import { Panel } from "@/components/admin/shell";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/primitives";
import type { MediaItem } from "@/app/api/admin/media/route";
import { Check, Copy, Trash2, Upload } from "lucide-react";
import * as React from "react";

export function MediaLibrary() {
  const [items, setItems] = React.useState<MediaItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [uploadsEnabled, setUploadsEnabled] = React.useState(false);
  const [url, setUrl] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [message, setMessage] = React.useState<{ text: string; ok: boolean } | null>(
    null,
  );
  const [copied, setCopied] = React.useState<string | null>(null);

  const load = React.useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/media");
      const data = (await res.json()) as {
        items: MediaItem[];
        uploadsEnabled: boolean;
      };
      setItems(data.items ?? []);
      setUploadsEnabled(data.uploadsEnabled);
    } finally {
      setLoading(false);
    }
  }, []);

  // Loading the library from the server on mount — an external-system sync.
  /* eslint-disable react-hooks/set-state-in-effect -- external-system sync (server fetch) */
  React.useEffect(() => {
    load();
  }, [load]);

  async function addUrl(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setMessage(null);

    try {
      const res = await fetch("/api/admin/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? "Could not add that image.");

      setUrl("");
      setMessage({ text: "Image added to the library.", ok: true });
      await load();
    } catch (error) {
      setMessage({ text: (error as Error).message, ok: false });
    } finally {
      setBusy(false);
    }
  }

  async function upload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    setBusy(true);
    setMessage(null);

    try {
      const form = new FormData();
      form.append("file", file);

      const res = await fetch("/api/admin/media", { method: "POST", body: form });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? "Upload failed.");

      setMessage({ text: `${file.name} uploaded.`, ok: true });
      await load();
    } catch (error) {
      setMessage({ text: (error as Error).message, ok: false });
    } finally {
      setBusy(false);
      event.target.value = "";
    }
  }

  async function remove(id: string) {
    await fetch(`/api/admin/media?id=${id}`, { method: "DELETE" });
    await load();
  }

  async function copy(value: string) {
    await navigator.clipboard.writeText(value);
    setCopied(value);
    setTimeout(() => setCopied(null), 1500);
  }

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-[1fr_320px]">
      <Panel title="Library" description={`${items.length} image${items.length === 1 ? "" : "s"}`}>
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="aspect-square w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <p className="py-12 text-center text-[11px] text-muted">
            Nothing here yet. Add an image URL or upload a file.
          </p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {items.map((item) => (
              <li key={item.id} className="group border border-line bg-beige-100">
                <span className="relative block aspect-square overflow-hidden bg-beige-300">
                  {/* Plain img: media URLs are arbitrary hosts and next/image
                      would reject any that aren't in remotePatterns. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={item.url}
                    alt={item.name}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </span>

                <div className="flex items-center gap-1 p-1.5">
                  <span className="min-w-0 flex-1 truncate text-[9px] text-muted">
                    {item.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => copy(item.url)}
                    aria-label={`Copy URL for ${item.name}`}
                    className="shrink-0 cursor-pointer p-1 text-muted transition-colors hover:text-green-700"
                  >
                    {copied === item.url ? (
                      <Check className="h-3 w-3 text-green-600" aria-hidden />
                    ) : (
                      <Copy className="h-3 w-3" aria-hidden />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => remove(item.id)}
                    aria-label={`Remove ${item.name}`}
                    className="shrink-0 cursor-pointer p-1 text-muted transition-colors hover:text-[--color-danger]"
                  >
                    <Trash2 className="h-3 w-3" aria-hidden />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Add by URL">
          <form onSubmit={addUrl} className="flex flex-col gap-3">
            <Field label="Image URL">
              <Input
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://…"
                required
              />
            </Field>
            <Button type="submit" size="sm" loading={busy}>
              Add to Library
            </Button>
          </form>
        </Panel>

        <Panel title="Upload a file">
          {uploadsEnabled ? (
            <label className="flex cursor-pointer flex-col items-center gap-2 border border-dashed border-line py-8 transition-colors hover:border-green-700">
              <Upload className="h-5 w-5 text-green-700" aria-hidden />
              <span className="text-[11px] text-green-900">Choose an image</span>
              <span className="text-[9px] text-muted">
                JPEG, PNG, WebP, AVIF or SVG · max 5 MB
              </span>
              <input
                type="file"
                accept="image/*"
                onChange={upload}
                disabled={busy}
                className="sr-only"
              />
            </label>
          ) : (
            <p className="border border-gold-500/30 bg-gold-500/8 px-3 py-2.5 text-[10px] leading-relaxed text-green-900">
              File uploads need Supabase Storage. Add your Supabase keys to{" "}
              <code className="font-mono text-[9px]">.env.local</code> to enable them.
              Until then, paste image URLs — everything else works the same.
            </p>
          )}
        </Panel>

        {message && (
          <p
            role="status"
            className={`border px-3 py-2.5 text-[10px] ${
              message.ok
                ? "border-green-200 bg-green-50 text-green-700"
                : "border-[--color-danger]/30 bg-[--color-danger]/8 text-[--color-danger]"
            }`}
          >
            {message.text}
          </p>
        )}
      </div>
    </div>
  );
}

/* eslint-enable react-hooks/set-state-in-effect */
