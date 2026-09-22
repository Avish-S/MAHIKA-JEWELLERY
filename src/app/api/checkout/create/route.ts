import { getCurrentUser } from "@/services/auth";
import { getSettings } from "@/services/cms";
import { prepareCart } from "@/services/orders";
import {
  assertPaymentsSafe,
  createPaymentOrder,
  paymentProvider,
  publicKeyId,
} from "@/services/payments";
import { getShippingRate } from "@/services/shipping";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  lines: z.array(
    z.object({
      productId: z.string(),
      variantId: z.string().optional(),
      quantity: z.number().int().min(1).max(99),
    }),
  ).min(1),
  couponCode: z.string().optional().nullable(),
  pincode: z.string().regex(/^\d{6}$/, { error: "Enter a valid 6-digit PIN code." }),
});

/**
 * Step 1 of checkout: price the cart on the server and open a payment order.
 *
 * No stock is touched here — that only happens after the signature is verified
 * in /api/checkout/verify.
 */
export async function POST(request: Request) {
  const settings = await getSettings();

  if (!settings.paymentsEnabled) {
    return NextResponse.json(
      { message: "Payments are currently disabled." },
      { status: 503 },
    );
  }

  try {
    // Hard guard against taking mock/fake money in production. If payments are
    // enabled in Settings but no real provider is configured yet, degrade to a
    // clean "coming soon" message instead of throwing a 500 at the customer.
    assertPaymentsSafe();
  } catch {
    return NextResponse.json(
      { message: "Online payments are being set up. Please check back shortly." },
      { status: 503 },
    );
  }

  const payload = await request.json().catch(() => null);
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { message: z.flattenError(parsed.error).fieldErrors.pincode?.[0] ?? "Invalid cart." },
      { status: 400 },
    );
  }

  const { lines, couponCode, pincode } = parsed.data;
  const user = await getCurrentUser();

  const prepared = await prepareCart(lines, couponCode);

  if (prepared.items.length === 0) {
    return NextResponse.json(
      { message: "Nothing in your bag is available to purchase.", issues: prepared.issues },
      { status: 400 },
    );
  }

  // Live courier rate replaces the flat estimate when Shiprocket is configured.
  const weight = prepared.lines.reduce(
    (sum, l) => sum + (l.product.weightGrams ?? 20) * l.quantity,
    0,
  );
  const rate = await getShippingRate(
    pincode,
    weight,
    prepared.totals.subtotal - prepared.totals.discount,
    settings,
  );

  const totals = {
    ...prepared.totals,
    shipping: rate.rate,
    total:
      prepared.totals.total - prepared.totals.shipping + rate.rate,
  };

  const receipt = `rcpt_${Date.now().toString(36)}`;
  const providerOrder = await createPaymentOrder(totals.total, receipt);

  return NextResponse.json({
    provider: paymentProvider,
    keyId: publicKeyId,
    orderId: providerOrder.id,
    amount: totals.total,
    currency: "INR",
    totals,
    items: prepared.items,
    issues: prepared.issues,
    couponError: prepared.couponError,
    shipping: { courier: rate.courier, estimatedDays: rate.estimatedDays },
    prefill: user
      ? { name: user.name, email: user.email, contact: user.phone ?? "" }
      : null,
    brand: settings.brand.name,
  });
}
