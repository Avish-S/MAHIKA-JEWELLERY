import { cn } from "@/lib/utils";
import { Star } from "lucide-react";
import * as React from "react";

/* ---------------------------------------------------------------- Container */

export function Container({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("mx-auto w-full max-w-[1400px] px-4 sm:px-6", className)}>
      {children}
    </div>
  );
}

/* -------------------------------------------------------------------- Badge */

type BadgeTone = "green" | "gold" | "danger" | "neutral" | "outline";

const tones: Record<BadgeTone, string> = {
  green: "bg-green-800 text-beige-100",
  gold: "bg-gold-500 text-green-950",
  danger: "bg-[--color-danger] text-white",
  neutral: "bg-beige-300 text-green-900",
  outline: "border border-green-800/30 text-green-800",
};

export function Badge({
  tone = "green",
  className,
  children,
}: {
  tone?: BadgeTone;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-[2px] px-2 py-1 text-[9px] font-semibold uppercase tracking-luxe",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ------------------------------------------------------------- Section head */

export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2",
        align === "center" ? "items-center text-center" : "items-start",
        className,
      )}
    >
      {eyebrow && (
        <span className="text-[10px] font-medium uppercase tracking-luxe-wide text-gold-600">
          {eyebrow}
        </span>
      )}
      <h2 className="text-3xl text-green-900 sm:text-4xl">{title}</h2>
      <div
        className={cn("h-px w-16 rule-gold", align === "center" && "mx-auto")}
      />
      {subtitle && (
        <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
          {subtitle}
        </p>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ Ratings */

export function Rating({
  value,
  count,
  size = 11,
  className,
}: {
  value: number;
  count?: number;
  size?: number;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span
        className="inline-flex items-center gap-px"
        role="img"
        aria-label={`Rated ${value.toFixed(1)} out of 5`}
      >
        {[0, 1, 2, 3, 4].map((i) => {
          // Fractional fill for the partial star, e.g. 4.5 -> half-filled 5th.
          const fill = Math.max(0, Math.min(1, value - i));
          return (
            <span
              key={i}
              className="relative inline-block"
              style={{ width: size, height: size }}
              aria-hidden
            >
              <Star
                className="absolute inset-0 text-gold-500/30"
                style={{ width: size, height: size }}
                strokeWidth={1.5}
              />
              <span
                className="absolute inset-0 overflow-hidden"
                style={{ width: `${fill * 100}%` }}
              >
                <Star
                  className="text-gold-500"
                  style={{ width: size, height: size }}
                  fill="currentColor"
                  strokeWidth={1.5}
                />
              </span>
            </span>
          );
        })}
      </span>
      {count !== undefined && (
        <span className="text-[10px] text-muted">({count})</span>
      )}
    </span>
  );
}

/* --------------------------------------------------------------- Skeletons */

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-[2px]", className)} />;
}

/* ------------------------------------------------------------ Empty states */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon?: React.ComponentType<{ className?: string }>;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 px-6 py-20 text-center">
      {Icon && (
        <span className="flex h-14 w-14 items-center justify-center rounded-full border border-line bg-beige-100">
          <Icon className="h-6 w-6 text-green-700" />
        </span>
      )}
      <h3 className="text-xl text-green-900">{title}</h3>
      {description && (
        <p className="max-w-sm text-sm text-muted">{description}</p>
      )}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}
