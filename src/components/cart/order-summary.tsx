"use client";

import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import type { CartTotals } from "@/types";
import { Check, Tag, Truck, X } from "lucide-react";
import * as React from "react";

/** Shared money panel for the cart and checkout pages. */
export function OrderSummary({
  totals,
  couponInput,
  onCoupon,
  couponError,
  freeShippingThreshold,
  children,
}: {
  totals: CartTotals;
  couponInput?: string;
  onCoupon?: (code: string) => void;
  couponError?: string | null;
  freeShippingThreshold?: number;
  children?: React.ReactNode;
}) {
  const [code, setCode] = React.useState(couponInput ?? "");

  const remaining =
    freeShippingThreshold && totals.shipping > 0
      ? freeShippingThreshold - (totals.subtotal - totals.discount)
      : 0;

  return (
    <div className="flex flex-col gap-4 border border-line bg-beige-50 p-5">
      <h2 className="text-lg text-green-900">Order Summary</h2>

      {/* Deliberately not a <form>: this panel renders inside the checkout
          form, and nested forms are invalid HTML — the browser would associate
          "Apply" with the outer form and fire the payment submit. */}
      {onCoupon && (
        <div className="flex flex-col gap-1.5">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Tag
                className="absolute left-2.5 top-1/2 h-3 w-3 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <input
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  // Enter should apply the coupon, not submit the checkout.
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onCoupon(code.trim());
                  }
                }}
                placeholder="Coupon code"
                aria-label="Coupon code"
                className="w-full rounded-[2px] border border-line bg-beige-100 py-2 pl-7 pr-2 text-[11px] uppercase tracking-luxe text-green-900 outline-none transition-colors focus:border-green-700"
              />
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => onCoupon(code.trim())}
            >
              Apply
            </Button>
          </div>

          {couponError && (
            <p role="alert" className="flex items-center gap-1 text-[10px] text-[--color-danger]">
              <X className="h-3 w-3 shrink-0" aria-hidden />
              {couponError}
            </p>
          )}
          {totals.couponCode && !couponError && (
            <p className="flex items-center gap-1 text-[10px] text-green-600">
              <Check className="h-3 w-3 shrink-0" aria-hidden />
              {totals.couponCode} applied — you saved {formatINR(totals.discount)}
            </p>
          )}
        </div>
      )}

      {remaining > 0 && (
        <p className="flex items-start gap-2 border border-gold-500/30 bg-gold-500/8 px-3 py-2 text-[10px] leading-relaxed text-green-900">
          <Truck className="mt-px h-3 w-3 shrink-0 text-gold-600" aria-hidden />
          Add <strong>{formatINR(remaining)}</strong> more to unlock free shipping.
        </p>
      )}

      <dl className="flex flex-col gap-2 border-t border-line pt-4 text-xs">
        <Row label="Subtotal" value={formatINR(totals.subtotal)} />
        {totals.discount > 0 && (
          <Row
            label="Discount"
            value={`− ${formatINR(totals.discount)}`}
            tone="success"
          />
        )}
        <Row label="Taxable value" value={formatINR(totals.taxable)} muted />
        <Row label="GST" value={formatINR(totals.gst)} muted />
        <Row
          label="Shipping"
          value={totals.shipping === 0 ? "Free" : formatINR(totals.shipping)}
          tone={totals.shipping === 0 ? "success" : undefined}
        />
        {totals.handling > 0 && (
          <Row label="Handling" value={formatINR(totals.handling)} />
        )}

        <div className="mt-2 flex items-baseline justify-between border-t border-line pt-3">
          <dt className="text-sm font-medium text-green-900">Total</dt>
          <dd className="text-xl font-medium text-green-800">
            {formatINR(totals.total)}
          </dd>
        </div>
      </dl>

      {children}
    </div>
  );
}

function Row({
  label,
  value,
  muted,
  tone,
}: {
  label: string;
  value: string;
  muted?: boolean;
  tone?: "success";
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className={muted ? "text-muted" : "text-ink-soft"}>{label}</dt>
      <dd
        className={
          tone === "success"
            ? "text-green-600"
            : muted
              ? "text-muted"
              : "text-green-900"
        }
      >
        {value}
      </dd>
    </div>
  );
}
