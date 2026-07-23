"use client";

import type { PromoPopup as PromoPopupConfig } from "@/types";
import { X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import * as React from "react";

const KEY = "mahika.popup.dismissed";

/** Optional promotional popup (Spec Doc 1A §6), fully configurable in admin. */
export function PromoPopup({ popup }: { popup: PromoPopupConfig }) {
  const [open, setOpen] = React.useState(false);
  const closeRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    // Respect a previous dismissal for the configured number of days.
    const dismissedAt = Number(localStorage.getItem(KEY) ?? 0);
    const elapsedDays = (Date.now() - dismissedAt) / 86_400_000;
    if (dismissedAt && elapsedDays < popup.dismissDays) return;

    const timer = setTimeout(() => setOpen(true), popup.delayMs);
    return () => clearTimeout(timer);
  }, [popup.delayMs, popup.dismissDays]);

  const dismiss = React.useCallback(() => {
    localStorage.setItem(KEY, String(Date.now()));
    setOpen(false);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    closeRef.current?.focus();
    const onEscape = (e: KeyboardEvent) => e.key === "Escape" && dismiss();
    document.addEventListener("keydown", onEscape);
    return () => document.removeEventListener("keydown", onEscape);
  }, [open, dismiss]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <button
        aria-label="Close offer"
        tabIndex={-1}
        onClick={dismiss}
        className="absolute inset-0 cursor-default bg-green-950/60 animate-fade-in"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="popup-title"
        className="relative grid w-full max-w-2xl overflow-hidden bg-beige-50 shadow-pop animate-fade-up sm:grid-cols-2"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={dismiss}
          aria-label="Close offer"
          className="absolute right-2 top-2 z-10 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-beige-50/90 text-green-900 transition-colors hover:bg-beige-300"
        >
          <X className="h-3.5 w-3.5" aria-hidden />
        </button>

        {popup.image && (
          <div className="relative hidden min-h-56 sm:block">
            <Image src={popup.image} alt="" fill sizes="320px" className="object-cover" />
          </div>
        )}

        <div
          className={`flex flex-col items-start justify-center gap-3 p-8 ${
            popup.image ? "" : "sm:col-span-2 sm:items-center sm:text-center"
          }`}
        >
          <h2 id="popup-title" className="text-2xl leading-tight text-green-900">
            {popup.title}
          </h2>
          <span className="h-px w-14 rule-gold" aria-hidden />
          <p className="text-xs leading-relaxed text-muted">{popup.body}</p>
          <Link
            href={popup.ctaHref}
            onClick={dismiss}
            className="mt-2 inline-flex rounded-[2px] bg-green-800 px-6 py-2.5 text-[10px] font-semibold uppercase tracking-luxe text-beige-100 transition-colors hover:bg-green-700"
          >
            {popup.ctaLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}
