import type { CartTotals, Coupon, Product, Settings } from "@/types";

/**
 * Money engine (Spec Doc 3B §Business Rules).
 *
 * Every amount is an integer in paise. Rounding happens once, at the end of
 * each derived figure, with Math.round — so a line total can never drift by a
 * paisa against what the payment gateway is asked to charge.
 *
 * This module is pure and shared by the product page, cart and checkout. The
 * server recomputes it at checkout and ignores whatever the client claims.
 */

export interface PricedLine {
  product: Product;
  variantId?: string;
  quantity: number;
  /** Unit price including any variant delta, paise. */
  unitPrice: number;
  lineTotal: number;
  gstRate: number;
}

/** Resolve the effective unit price for a product + optional variant. */
export function unitPriceFor(product: Product, variantId?: string) {
  const variant = variantId
    ? product.variants.find((v) => v.id === variantId)
    : undefined;
  return product.price + (variant?.priceDelta ?? 0);
}

/** Stock available for a product + optional variant. */
export function stockFor(product: Product, variantId?: string) {
  const variant = variantId
    ? product.variants.find((v) => v.id === variantId)
    : undefined;
  return variant ? variant.stock : product.stock;
}

/**
 * Split an inclusive price into net + tax.
 * When prices include GST, the tax is already inside the number:
 *   net = gross / (1 + rate)   tax = gross - net
 */
export function gstBreakdown(
  grossOrNet: number,
  ratePercent: number,
  pricesIncludeGst: boolean,
) {
  if (ratePercent <= 0) return { net: grossOrNet, tax: 0, gross: grossOrNet };

  const multiplier = 1 + ratePercent / 100;

  if (pricesIncludeGst) {
    const net = Math.round(grossOrNet / multiplier);
    return { net, tax: grossOrNet - net, gross: grossOrNet };
  }

  const tax = Math.round(grossOrNet * (ratePercent / 100));
  return { net: grossOrNet, tax, gross: grossOrNet + tax };
}

export interface CouponResult {
  valid: boolean;
  discount: number;
  reason?: string;
}

/**
 * Coupon validation (Spec Doc 3B §Business Rules: coupon logic).
 * Returns a reason on failure so the UI can say *why*, not just "invalid".
 */
export function applyCoupon(
  coupon: Coupon | null,
  lines: PricedLine[],
  subtotal: number,
  opts: { userUsageCount?: number } = {},
): CouponResult {
  if (!coupon) return { valid: false, discount: 0, reason: "Coupon not found." };

  const now = Date.now();

  if (!coupon.active)
    return { valid: false, discount: 0, reason: "This coupon is no longer active." };

  if (new Date(coupon.startsAt).getTime() > now)
    return { valid: false, discount: 0, reason: "This coupon isn't active yet." };

  if (new Date(coupon.expiresAt).getTime() < now)
    return { valid: false, discount: 0, reason: "This coupon has expired." };

  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit)
    return { valid: false, discount: 0, reason: "This coupon has been fully redeemed." };

  if (
    coupon.perUserLimit > 0 &&
    (opts.userUsageCount ?? 0) >= coupon.perUserLimit
  )
    return {
      valid: false,
      discount: 0,
      reason: "You've already used this coupon.",
    };

  // Category-restricted coupons only discount the eligible portion of the cart.
  const eligible = coupon.categoryIds.length
    ? lines.filter((l) => coupon.categoryIds.includes(l.product.categoryId))
    : lines;

  const eligibleTotal = eligible.reduce((sum, l) => sum + l.lineTotal, 0);

  if (eligibleTotal === 0)
    return {
      valid: false,
      discount: 0,
      reason: "This coupon doesn't apply to anything in your bag.",
    };

  if (subtotal < coupon.minOrderValue)
    return {
      valid: false,
      discount: 0,
      reason: `Add ${formatShort(coupon.minOrderValue - subtotal)} more to use this coupon.`,
    };

  let discount =
    coupon.type === "percent"
      ? Math.round(eligibleTotal * (coupon.value / 100))
      : coupon.value;

  if (coupon.type === "percent" && coupon.maxDiscount > 0)
    discount = Math.min(discount, coupon.maxDiscount);

  // A coupon must never exceed the value of the goods it applies to.
  discount = Math.min(discount, eligibleTotal);

  return { valid: true, discount };
}

function formatShort(paise: number) {
  return `₹${Math.ceil(paise / 100).toLocaleString("en-IN")}`;
}

/** Shipping per the admin's configured rules. */
export function shippingFor(subtotalAfterDiscount: number, settings: Settings) {
  const { freeShippingThreshold, flatRate } = settings.shipping;
  if (freeShippingThreshold > 0 && subtotalAfterDiscount >= freeShippingThreshold)
    return 0;
  return flatRate;
}

/**
 * The single source of truth for cart totals. Discount is applied before tax
 * and shipping; GST is computed per line so mixed rates stay correct.
 */
export function computeTotals({
  lines,
  settings,
  coupon,
  userUsageCount,
}: {
  lines: PricedLine[];
  settings: Settings;
  coupon?: Coupon | null;
  userUsageCount?: number;
}): CartTotals & { couponError?: string } {
  const subtotal = lines.reduce((sum, l) => sum + l.lineTotal, 0);

  const couponResult = coupon
    ? applyCoupon(coupon, lines, subtotal, { userUsageCount })
    : { valid: false, discount: 0, reason: undefined };

  const discount = couponResult.valid ? couponResult.discount : 0;
  const afterDiscount = Math.max(0, subtotal - discount);

  // Spread the discount across lines proportionally so each line's GST is
  // computed against what the customer actually pays for it.
  let taxable = 0;
  let gst = 0;

  for (const line of lines) {
    const share = subtotal > 0 ? line.lineTotal / subtotal : 0;
    const lineAfterDiscount = Math.round(line.lineTotal - discount * share);
    const { net, tax } = gstBreakdown(
      lineAfterDiscount,
      line.gstRate,
      settings.tax.pricesIncludeGst,
    );
    taxable += net;
    gst += tax;
  }

  const shipping = lines.length ? shippingFor(afterDiscount, settings) : 0;
  const handling = lines.length ? settings.shipping.handlingFee : 0;

  // When prices include GST, `afterDiscount` is already the gross for goods.
  const goods = settings.tax.pricesIncludeGst ? afterDiscount : taxable + gst;
  const total = goods + shipping + handling;

  return {
    subtotal,
    discount,
    taxable,
    gst,
    shipping,
    handling,
    total,
    couponCode: couponResult.valid ? coupon?.code : undefined,
    couponError: coupon && !couponResult.valid ? couponResult.reason : undefined,
  };
}

/** Estimated delivery window, formatted for display. */
export function deliveryEstimate(settings: Settings) {
  const { estimatedDaysMin, estimatedDaysMax } = settings.shipping;
  const fmt = (days: number) =>
    new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short" }).format(
      new Date(Date.now() + days * 86_400_000),
    );
  return { from: fmt(estimatedDaysMin), to: fmt(estimatedDaysMax) };
}
