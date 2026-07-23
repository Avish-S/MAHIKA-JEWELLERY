"use client";

import { cn } from "@/lib/utils";
import * as React from "react";

/** Spec Doc 4 — Forms: consistent fields, accessible labels, clear error states. */

export interface FieldProps {
  label?: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
  htmlFor?: string;
  className?: string;
}

export function Field({
  label,
  hint,
  error,
  required,
  children,
  htmlFor,
  className,
}: FieldProps) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      {label && (
        <label
          htmlFor={htmlFor}
          className="text-[10px] font-medium uppercase tracking-luxe text-green-900"
        >
          {label}
          {required && <span className="ml-0.5 text-[--color-danger]">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p role="alert" className="text-[11px] text-[--color-danger]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[11px] text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

const base =
  "w-full rounded-[2px] border bg-beige-50 px-3 py-2.5 text-sm text-ink placeholder:text-muted/70 " +
  "transition-colors duration-200 outline-none " +
  "focus:border-green-700 disabled:cursor-not-allowed disabled:opacity-60";

export const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }
>(function Input({ className, invalid, ...props }, ref) {
  return (
    <input
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        base,
        invalid ? "border-[--color-danger]" : "border-line",
        className,
      )}
      {...props}
    />
  );
});

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement> & { invalid?: boolean }
>(function Textarea({ className, invalid, ...props }, ref) {
  return (
    <textarea
      ref={ref}
      aria-invalid={invalid || undefined}
      className={cn(
        base,
        "min-h-24 resize-y",
        invalid ? "border-[--color-danger]" : "border-line",
        className,
      )}
      {...props}
    />
  );
});

export const Select = React.forwardRef<
  HTMLSelectElement,
  React.SelectHTMLAttributes<HTMLSelectElement>
>(function Select({ className, children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={cn(base, "cursor-pointer appearance-none pr-8", className)}
      {...props}
    >
      {children}
    </select>
  );
});

export const Checkbox = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Checkbox({ className, ...props }, ref) {
  return (
    <input
      ref={ref}
      type="checkbox"
      className={cn(
        "h-3.5 w-3.5 shrink-0 cursor-pointer rounded-[1px] border border-beige-500",
        "accent-green-800",
        className,
      )}
      {...props}
    />
  );
});
