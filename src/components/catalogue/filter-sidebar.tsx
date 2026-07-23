"use client";

import type { ResolvedFilterGroup } from "@/services/catalog";
import { cn, formatINR } from "@/lib/utils";
import { ChevronDown, SlidersHorizontal, X } from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import * as React from "react";

/**
 * The filter sidebar renders *only* what the admin has configured — there is no
 * hardcoded group, option or label anywhere in this file (Spec Doc 1A §9).
 * Every group arrives pre-resolved with live counts from the catalogue service.
 */
export function FilterSidebar({
  groups,
  className,
}: {
  groups: ResolvedFilterGroup[];
  className?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const [mobileOpen, setMobileOpen] = React.useState(false);

  const selected = React.useCallback(
    (slug: string) => {
      const raw = searchParams.getAll(slug);
      return raw.flatMap((v) => v.split(",")).filter(Boolean);
    },
    [searchParams],
  );

  function commit(next: URLSearchParams) {
    // Any filter change invalidates the current page number.
    next.delete("page");
    const qs = next.toString();
    router.push(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  function toggleOption(slug: string, value: string, type: string) {
    const next = new URLSearchParams(searchParams.toString());
    const current = selected(slug);

    let updated: string[];
    if (type === "radio" || type === "dropdown") {
      updated = current.includes(value) ? [] : [value];
    } else {
      updated = current.includes(value)
        ? current.filter((v) => v !== value)
        : [...current, value];
    }

    next.delete(slug);
    if (updated.length) next.set(slug, updated.join(","));
    commit(next);
  }

  function setPrice(min: number, max: number, bounds: { min: number; max: number }) {
    const next = new URLSearchParams(searchParams.toString());
    // Only pin a bound to the URL when it actually narrows the result set.
    if (min > bounds.min) next.set("min", String(min));
    else next.delete("min");
    if (max < bounds.max) next.set("max", String(max));
    else next.delete("max");
    commit(next);
  }

  function clearAll() {
    const next = new URLSearchParams();
    const q = searchParams.get("q");
    const sort = searchParams.get("sort");
    const view = searchParams.get("view");
    if (q) next.set("q", q);
    if (sort) next.set("sort", sort);
    if (view) next.set("view", view);
    commit(next);
  }

  const activeCount = groups.reduce(
    (sum, g) => sum + (g.type === "range" ? 0 : selected(g.slug).length),
    0,
  );
  const priceActive = searchParams.has("min") || searchParams.has("max");
  const totalActive = activeCount + (priceActive ? 1 : 0);

  const panel = (
    <div className="flex flex-col bg-green-800 text-beige-200">
      <div className="flex items-center justify-between border-b border-beige-300/12 px-5 py-4">
        <h2 className="text-[11px] font-semibold uppercase tracking-luxe text-beige-100">
          Filter By
        </h2>
        <div className="flex items-center gap-3">
          {totalActive > 0 && (
            <button
              type="button"
              onClick={clearAll}
              className="cursor-pointer text-[9px] uppercase tracking-luxe text-gold-400 transition-opacity hover:opacity-75"
            >
              Clear ({totalActive})
            </button>
          )}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close filters"
            className="cursor-pointer text-beige-200 lg:hidden"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {groups.map((group) => (
          <FilterGroupBlock
            key={group.id}
            group={group}
            selected={selected(group.slug)}
            onToggle={(value) => toggleOption(group.slug, value, group.type)}
            priceValue={{
              min: Number(searchParams.get("min")) || group.range?.min || 0,
              max: Number(searchParams.get("max")) || group.range?.max || 0,
            }}
            onPrice={setPrice}
          />
        ))}
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile trigger */}
      <button
        type="button"
        onClick={() => setMobileOpen(true)}
        className="flex cursor-pointer items-center gap-2 border border-line bg-beige-50 px-4 py-2.5 text-[10px] font-medium uppercase tracking-luxe text-green-900 lg:hidden"
      >
        <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
        Filters
        {totalActive > 0 && (
          <span className="flex h-4 min-w-4 items-center justify-center rounded-full bg-green-800 px-1 text-[8px] text-beige-100">
            {totalActive}
          </span>
        )}
      </button>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            aria-label="Close filters"
            tabIndex={-1}
            onClick={() => setMobileOpen(false)}
            className="absolute inset-0 cursor-default bg-green-950/50 animate-fade-in"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            className="absolute inset-y-0 left-0 w-[86%] max-w-xs overflow-hidden shadow-pop"
          >
            {panel}
          </div>
        </div>
      )}

      <aside className={cn("hidden lg:block", className)}>{panel}</aside>
    </>
  );
}

/* ------------------------------------------------------------------ group -- */

function FilterGroupBlock({
  group,
  selected,
  onToggle,
  priceValue,
  onPrice,
}: {
  group: ResolvedFilterGroup;
  selected: string[];
  onToggle: (value: string) => void;
  priceValue: { min: number; max: number };
  onPrice: (min: number, max: number, bounds: { min: number; max: number }) => void;
}) {
  const [open, setOpen] = React.useState(!group.collapsed);
  const contentId = `filter-${group.id}`;

  return (
    <section className="border-b border-beige-300/12">
      <h3>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls={contentId}
          className="flex w-full cursor-pointer items-center justify-between px-5 py-3.5 text-left"
        >
          <span className="text-[10px] font-semibold uppercase tracking-luxe text-beige-100">
            {group.name}
          </span>
          <ChevronDown
            className={cn(
              "h-3.5 w-3.5 text-beige-300/60 transition-transform duration-300",
              open && "rotate-180",
            )}
            aria-hidden
          />
        </button>
      </h3>

      {open && (
        <div id={contentId} className="px-5 pb-4">
          {group.type === "range" && group.range ? (
            <PriceRange
              bounds={group.range}
              value={priceValue}
              onChange={onPrice}
            />
          ) : group.type === "color" ? (
            <ul className="flex flex-wrap gap-2">
              {group.options.map((option) => {
                const active = selected.includes(option.value);
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      onClick={() => onToggle(option.value)}
                      aria-pressed={active}
                      title={`${option.label} (${option.count})`}
                      className={cn(
                        "h-6 w-6 cursor-pointer rounded-full border-2 transition-all",
                        active
                          ? "border-gold-400 scale-110"
                          : "border-beige-300/25 hover:border-beige-300/60",
                      )}
                      style={{ backgroundColor: option.colorHex ?? "#ccc" }}
                    >
                      <span className="sr-only">{option.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <ul className="flex flex-col gap-2">
              {group.options.map((option) => {
                const active = selected.includes(option.value);
                return (
                  <li key={option.value}>
                    <label className="group flex cursor-pointer items-center gap-2.5">
                      <input
                        type={group.type === "radio" ? "radio" : "checkbox"}
                        name={group.slug}
                        checked={active}
                        onChange={() => onToggle(option.value)}
                        className="h-3 w-3 shrink-0 cursor-pointer accent-gold-500"
                      />
                      <span
                        className={cn(
                          "flex-1 text-[11px] transition-colors",
                          active
                            ? "text-gold-400"
                            : "text-beige-200/80 group-hover:text-beige-100",
                        )}
                      >
                        {option.label}
                      </span>
                      <span className="text-[10px] text-beige-300/40">
                        ({option.count})
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}

/* ------------------------------------------------------------ price range -- */

/**
 * Dual-handle range. Committing on pointer-up (not on every input event) keeps
 * us from firing a navigation per pixel of drag.
 */
function PriceRange({
  bounds,
  value,
  onChange,
}: {
  bounds: { min: number; max: number; step: number; unit?: string };
  value: { min: number; max: number };
  onChange: (min: number, max: number, bounds: { min: number; max: number }) => void;
}) {
  const [local, setLocal] = React.useState(value);

  // Follow the URL when it changes (back button, "Clear all"), adjusted during
  // render so the handles never lag a frame behind the results.
  const [lastValue, setLastValue] = React.useState(value);
  if (value.min !== lastValue.min || value.max !== lastValue.max) {
    setLastValue(value);
    setLocal(value);
  }

  const commit = () => onChange(local.min, local.max, bounds);

  const pct = (v: number) =>
    ((v - bounds.min) / (bounds.max - bounds.min)) * 100;

  return (
    <div className="pt-1">
      <div className="relative h-5">
        {/* Track */}
        <span className="absolute top-2 h-0.5 w-full rounded bg-beige-300/20" aria-hidden />
        <span
          className="absolute top-2 h-0.5 rounded bg-gold-500"
          style={{ left: `${pct(local.min)}%`, right: `${100 - pct(local.max)}%` }}
          aria-hidden
        />

        <input
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={bounds.step}
          value={local.min}
          aria-label="Minimum price"
          onChange={(e) =>
            setLocal((s) => ({
              ...s,
              min: Math.min(Number(e.target.value), s.max - bounds.step),
            }))
          }
          onPointerUp={commit}
          onKeyUp={commit}
          className="pointer-events-none absolute top-0 h-5 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gold-500 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-gold-500"
        />
        <input
          type="range"
          min={bounds.min}
          max={bounds.max}
          step={bounds.step}
          value={local.max}
          aria-label="Maximum price"
          onChange={(e) =>
            setLocal((s) => ({
              ...s,
              max: Math.max(Number(e.target.value), s.min + bounds.step),
            }))
          }
          onPointerUp={commit}
          onKeyUp={commit}
          className="pointer-events-none absolute top-0 h-5 w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:pointer-events-auto [&::-webkit-slider-thumb]:h-3.5 [&::-webkit-slider-thumb]:w-3.5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:cursor-pointer [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-gold-500 [&::-moz-range-thumb]:pointer-events-auto [&::-moz-range-thumb]:h-3.5 [&::-moz-range-thumb]:w-3.5 [&::-moz-range-thumb]:cursor-pointer [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-gold-500"
        />
      </div>

      <div className="mt-2 flex items-center justify-between text-[10px] text-beige-200/70">
        <span>{formatINR(local.min)}</span>
        <span>{formatINR(local.max)}</span>
      </div>
    </div>
  );
}
