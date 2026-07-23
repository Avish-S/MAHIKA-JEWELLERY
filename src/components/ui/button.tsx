import { Slot } from "@/components/ui/slot";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import * as React from "react";

/**
 * Spec Doc 4 — Buttons: Primary, Secondary, Outline, Ghost.
 * States: hover, active, disabled, loading.
 */

type Variant = "primary" | "secondary" | "outline" | "ghost" | "gold" | "danger";
type Size = "sm" | "md" | "lg" | "icon";

const variants: Record<Variant, string> = {
  primary:
    "bg-green-800 text-beige-100 hover:bg-green-700 active:bg-green-900 border border-green-800",
  secondary:
    "bg-beige-300 text-green-900 hover:bg-beige-400 active:bg-beige-500 border border-beige-400",
  outline:
    "bg-transparent text-green-800 border border-green-800 hover:bg-green-800 hover:text-beige-100 active:bg-green-900",
  ghost:
    "bg-transparent text-green-800 border border-transparent hover:bg-green-800/8 active:bg-green-800/14",
  gold: "bg-gold-500 text-green-950 hover:bg-gold-400 active:bg-gold-600 border border-gold-500",
  danger:
    "bg-[--color-danger] text-white hover:opacity-90 active:opacity-100 border border-transparent",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-[10px]",
  md: "h-10 px-5 text-[11px]",
  lg: "h-12 px-8 text-xs",
  icon: "h-10 w-10",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  asChild?: boolean;
}

export function Button({
  className,
  variant = "primary",
  size = "md",
  loading = false,
  asChild = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-[2px] font-medium uppercase tracking-luxe",
        "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "disabled:pointer-events-none disabled:opacity-50",
        "cursor-pointer",
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
          <span>Please wait</span>
        </>
      ) : (
        children
      )}
    </Comp>
  );
}
