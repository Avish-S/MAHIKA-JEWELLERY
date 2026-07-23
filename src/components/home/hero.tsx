"use client";

import { Container } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";
import type { HeroSlide } from "@/types";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";

/** Editable hero carousel (Spec Doc 2A §Homepage). Slides come from the CMS. */
export function Hero({
  slides,
  autoplayMs = 6000,
}: {
  slides: HeroSlide[];
  autoplayMs?: number;
}) {
  const [index, setIndex] = React.useState(0);
  const [paused, setPaused] = React.useState(false);

  const count = slides.length;
  const go = React.useCallback(
    (next: number) => setIndex(((next % count) + count) % count),
    [count],
  );

  React.useEffect(() => {
    if (paused || count <= 1 || autoplayMs <= 0) return;

    // Respect the user's motion preference — an auto-advancing carousel is
    // exactly the kind of motion `prefers-reduced-motion` is meant to stop.
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) return;

    const timer = setInterval(() => setIndex((i) => (i + 1) % count), autoplayMs);
    return () => clearInterval(timer);
  }, [paused, count, autoplayMs]);

  if (!count) return null;

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured collections"
      className="relative isolate overflow-hidden bg-green-900"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      <div className="relative h-[420px] sm:h-[500px] lg:h-[560px]">
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
            aria-hidden={i !== index}
            className={cn(
              "absolute inset-0 transition-opacity duration-[1200ms] ease-[cubic-bezier(0.22,1,0.36,1)]",
              i === index ? "opacity-100" : "pointer-events-none opacity-0",
            )}
          >
            <Image
              src={slide.image}
              alt={slide.imageAlt}
              fill
              sizes="100vw"
              priority={i === 0}
              className={cn(
                "object-cover transition-transform duration-[8000ms] ease-out",
                i === index ? "scale-105" : "scale-100",
              )}
            />
            {/* Readability scrim. Slides are owner-uploaded and can be light or
                dark, so this has to hold contrast for the worst case — hence a
                near-opaque left edge rather than a gentle wash. */}
            <div className="absolute inset-0 bg-gradient-to-r from-green-950/95 via-green-950/70 to-green-950/15" />

            <Container className="relative flex h-full items-center">
              <div
                className={cn(
                  // Left padding keeps the copy clear of the prev arrow.
                  "max-w-xl pl-8 sm:pl-10",
                  i === index && "animate-fade-up",
                )}
              >
                <h1 className="font-display text-4xl uppercase leading-[1.05] tracking-[0.08em] text-beige-100 sm:text-5xl lg:text-[52px]">
                  {slide.title}
                </h1>

                {slide.subtitle && (
                  <p className="mt-3 font-display text-xl text-gold-300 sm:text-2xl">
                    {slide.subtitle}
                  </p>
                )}

                <span
                  className="my-5 flex h-px w-24 rule-gold opacity-70"
                  aria-hidden
                />

                {slide.body && (
                  <p className="max-w-sm text-sm leading-relaxed text-beige-200/85">
                    {slide.body}
                  </p>
                )}

                {slide.ctaLabel && slide.ctaHref && (
                  <Link
                    href={slide.ctaHref}
                    tabIndex={i === index ? 0 : -1}
                    className={cn(
                      "mt-7 inline-flex items-center rounded-[2px] bg-beige-200 px-8 py-3",
                      "text-[11px] font-semibold uppercase tracking-luxe text-green-900",
                      "transition-all duration-300 hover:bg-gold-500 hover:shadow-lift",
                    )}
                  >
                    {slide.ctaLabel}
                  </Link>
                )}
              </div>
            </Container>
          </div>
        ))}

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={() => go(index - 1)}
              aria-label="Previous slide"
              className="absolute left-0 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center text-beige-200/70 transition-all hover:text-gold-400 sm:left-2"
            >
              <ChevronLeft className="h-7 w-7" strokeWidth={1} aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => go(index + 1)}
              aria-label="Next slide"
              className="absolute right-0 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 cursor-pointer items-center justify-center text-beige-200/70 transition-all hover:text-gold-400 sm:right-2"
            >
              <ChevronRight className="h-7 w-7" strokeWidth={1} aria-hidden />
            </button>

            <div className="absolute bottom-6 left-1/2 z-10 flex -translate-x-1/2 items-center gap-2">
              {slides.map((slide, i) => (
                <button
                  key={slide.id}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Go to slide ${i + 1}: ${slide.title}`}
                  aria-current={i === index}
                  className={cn(
                    "h-1.5 cursor-pointer rounded-full transition-all duration-500",
                    i === index
                      ? "w-6 bg-gold-500"
                      : "w-1.5 bg-beige-200/50 hover:bg-beige-200/80",
                  )}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
