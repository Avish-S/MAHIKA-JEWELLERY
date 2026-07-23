import { computeTotals, unitPriceFor, type PricedLine } from "@/lib/pricing";
import { getSettings } from "@/services/cms";
import { db } from "@/services/db";
import type { CartLine, Coupon, Product } from "@/types";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  lines: z.array(
    z.object({
      productId: z.string(),
      variantId: z.string().optional(),
      quantity: z.number().int().min(1).max(99),
    }),
  ),
  couponCode: z.string().optional().nullable(),
});

/**
 * Resolves a client cart into priced lines and server-computed totals.
 *
 * The client sends ids and quantities only — never prices. Everything monetary
 * is derived here from the database, so tampering with localStorage changes
 * nothing about what gets charged.
 */
export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid cart." }, { status: 400 });
  }

  const { lines, couponCode } = parsed.data;
  const settings = await getSettings();

  const products = await db.list<Product>("products");
  const byId = new Map(products.map((p) => [p.id, p]));

  const resolved: PricedLine[] = [];
  const removed: string[] = [];

  for (const line of lines as CartLine[]) {
    const product = byId.get(line.productId);

    // Silently dropping a line the shopper can still see would be worse than
    // telling them: collect these and report back.
    if (!product || product.status !== "active") {
      removed.push(line.productId);
      continue;
    }

    const unitPrice = unitPriceFor(product, line.variantId);
    resolved.push({
      product,
      variantId: line.variantId,
      quantity: line.quantity,
      unitPrice,
      lineTotal: unitPrice * line.quantity,
      gstRate: product.gstRate || settings.tax.defaultGstRate,
    });
  }

  let coupon: Coupon | null = null;
  let unknownCoupon = false;

  if (couponCode?.trim()) {
    const coupons = await db.list<Coupon>("coupons");
    coupon =
      coupons.find(
        (c) => c.code.toUpperCase() === couponCode.trim().toUpperCase(),
      ) ?? null;

    // See prepareCart: a code matching nothing must be reported, or the shopper
    // sees no discount and no reason why.
    unknownCoupon = !coupon;
  }

  const totals = computeTotals({ lines: resolved, settings, coupon });

  return NextResponse.json({
    lines: resolved.map((l) => ({
      productId: l.product.id,
      variantId: l.variantId,
      title: l.product.title,
      slug: l.product.slug,
      image: l.product.images[0]?.url ?? "",
      sku: l.product.sku,
      unitPrice: l.unitPrice,
      mrp: l.product.mrp,
      lineTotal: l.lineTotal,
      quantity: l.quantity,
      stock: l.product.stock,
      gstRate: l.gstRate,
    })),
    totals,
    removed,
    couponError: unknownCoupon
      ? "That coupon code isn’t valid."
      : (totals.couponError ?? null),
    freeShippingThreshold: settings.shipping.freeShippingThreshold,
  });
}
