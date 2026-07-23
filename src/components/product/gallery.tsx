"use client";

import { cn } from "@/lib/utils";
import type { ProductImage } from "@/types";
import { Play } from "lucide-react";
import Image from "next/image";
import * as React from "react";

/**
 * Product gallery with hover-zoom on images and inline video playback
 * (Spec Doc 2A §Product Page + product videos).
 *
 * Images and videos share one filmstrip; images come first. The zoom (a
 * scale + transform-origin trick that tracks the cursor) applies to images
 * only; a selected video renders a native <video controls> instead.
 */
type Media =
  | { kind: "image"; url: string; alt: string }
  | { kind: "video"; url: string; alt: string };

export function Gallery({
  images,
  videos = [],
  title,
}: {
  images: ProductImage[];
  videos?: string[];
  title: string;
}) {
  const media = React.useMemo<Media[]>(() => {
    const imgs: Media[] = [...images]
      .sort((a, b) => a.order - b.order)
      .map((i) => ({ kind: "image", url: i.url, alt: i.alt || title }));
    const vids: Media[] = videos.map((url, i) => ({
      kind: "video",
      url,
      alt: `${title} — video ${i + 1}`,
    }));
    return [...imgs, ...vids];
  }, [images, videos, title]);

  const [active, setActive] = React.useState(0);
  const [zooming, setZooming] = React.useState(false);
  const [origin, setOrigin] = React.useState({ x: 50, y: 50 });

  if (!media.length) {
    return <div className="aspect-square w-full bg-beige-300" />;
  }

  const current = media[Math.min(active, media.length - 1)];

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "mouse" || current.kind !== "image") return;
    const rect = event.currentTarget.getBoundingClientRect();
    setOrigin({
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100,
    });
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row-reverse sm:gap-4">
      {/* Main viewer */}
      <div
        className={cn(
          "relative aspect-square flex-1 overflow-hidden border border-line bg-beige-100",
          current.kind === "image" && "cursor-zoom-in",
        )}
        onPointerEnter={(e) =>
          current.kind === "image" && e.pointerType === "mouse" && setZooming(true)
        }
        onPointerLeave={() => setZooming(false)}
        onPointerMove={onMove}
      >
        {current.kind === "image" ? (
          <>
            <Image
              key={current.url}
              src={current.url}
              alt={current.alt}
              fill
              sizes="(max-width: 640px) 100vw, 45vw"
              priority
              className={cn(
                "object-cover transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                zooming ? "scale-[2]" : "scale-100",
              )}
              style={zooming ? { transformOrigin: `${origin.x}% ${origin.y}%` } : undefined}
            />
            {!zooming && (
              <span className="pointer-events-none absolute bottom-3 right-3 rounded-[2px] bg-green-950/55 px-2 py-1 text-[9px] uppercase tracking-luxe text-beige-200">
                Hover to zoom
              </span>
            )}
          </>
        ) : (
          <video
            key={current.url}
            src={current.url}
            controls
            playsInline
            className="h-full w-full bg-black object-contain"
          />
        )}
      </div>

      {/* Filmstrip */}
      {media.length > 1 && (
        <ul className="flex gap-2 sm:flex-col" role="tablist" aria-label="Product media">
          {media.map((item, i) => (
            <li key={`${item.url}-${i}`}>
              <button
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`View ${item.kind} ${i + 1} of ${media.length}`}
                onClick={() => setActive(i)}
                onMouseEnter={() => item.kind === "image" && setActive(i)}
                className={cn(
                  "relative block h-16 w-16 cursor-pointer overflow-hidden border transition-all duration-300 sm:h-20 sm:w-20",
                  i === active
                    ? "border-gold-500 opacity-100"
                    : "border-line opacity-65 hover:opacity-100",
                )}
              >
                {item.kind === "image" ? (
                  <Image src={item.url} alt="" fill sizes="80px" className="object-cover" />
                ) : (
                  <span className="flex h-full w-full items-center justify-center bg-green-900">
                    <Play
                      className="h-5 w-5 text-beige-100"
                      fill="currentColor"
                      aria-hidden
                    />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
