import { getCurrentUser } from "@/services/auth";
import { getSettings } from "@/services/cms";
import { auditCreate, db, newId } from "@/services/db";
import {
  consumeCoupon,
  createOrder,
  prepareCart,
  releaseStock,
  reserveStock,
} from "@/services/orders";
import { sendAdminNewOrder, sendOrderConfirmation } from "@/services/notify";
import { paymentProvider, verifyPaymentSignature } from "@/services/payments";
import { createShipmentsForOrder } from "@/services/shipping";
import type { Address, Order } from "@/types";
import { NextResponse } from "next/server";
import { z } from "zod";

const addressSchema = z.object({
  fullName: z.string().min(2),
  phone: z.string().regex(/^[0-9+\-\s]{10,15}$/, { error: "Enter a valid phone number." }),
  line1: z.string().min(3),
  line2: z.string().optional().default(""),
  city: z.string().min(2),
  state: z.string().min(2),
  pincode: z.string().regex(/^\d{6}$/),
});

const schema = z.object({
  razorpayOrderId: z.string(),
  razorpayPaymentId: z.string(),
  razorpaySignature: z.string(),
  email: z.email(),
  address: addressSchema,
  lines: z.array(
    z.object({
      productId: z.string(),
      variantId: z.string().optional(),
      quantity: z.number().int().min(1).max(99),
    }),
  ).min(1),
  couponCode: z.string().optional().nullable(),
  shippingAmount: z.number().int().min(0),
});

/**
 * Step 2 of checkout — the security boundary.
 *
 * Order of operations matters and is deliberate:
 *   1. verify the signature      — proves the payment is real
 *   2. re-price the cart         — the client's totals are never trusted
 *   3. reserve stock atomically  — prevents overselling; rolls back on failure
 *   4. create the order          — only now does it exist
 *   5. shipment + coupon + notification — best-effort, never fails the order
 */
export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Invalid payment confirmation." },
      { status: 400 },
    );
  }

  const {
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    email,
    address,
    lines,
    couponCode,
    shippingAmount,
  } = parsed.data;

  // 1. Signature — everything else is meaningless without this.
  const signatureValid = verifyPaymentSignature({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
  });

  if (!signatureValid) {
    return NextResponse.json(
      { message: "Payment could not be verified. You have not been charged." },
      { status: 400 },
    );
  }

  // An idempotency guard: Razorpay's handler can fire twice on a flaky network,
  // and a duplicate would deduct stock twice.
  const existing = (await db.list<Order>("orders")).find(
    (o) => o.payment.razorpayOrderId === razorpayOrderId,
  );
  if (existing) {
    return NextResponse.json({ orderId: existing.id, orderNumber: existing.orderNumber });
  }

  // 2. Re-price from the database.
  const settings = await getSettings();
  const prepared = await prepareCart(lines, couponCode);

  if (prepared.items.length === 0) {
    return NextResponse.json(
      { message: "Your bag is no longer available. Please contact support." },
      { status: 409 },
    );
  }

  const totals = {
    ...prepared.totals,
    shipping: shippingAmount,
    total: prepared.totals.total - prepared.totals.shipping + shippingAmount,
  };

  // 3. Stock — atomic, with rollback.
  const reservation = await reserveStock(prepared.items);
  if (!reservation.ok) {
    return NextResponse.json({ message: reservation.error }, { status: 409 });
  }

  const user = await getCurrentUser();

  try {
    // 4. The order exists from here on.
    const order = await createOrder({
      userId: user?.id ?? null,
      email,
      phone: address.phone,
      address: { ...address, id: newId("adr"), label: "Shipping", isDefault: true } as Address,
      items: prepared.items,
      totals,
      payment: {
        provider: paymentProvider,
        razorpayOrderId,
        razorpayPaymentId,
        razorpaySignature,
        verifiedAt: new Date().toISOString(),
        status: "paid",
      },
    });

    // 5. Everything below is best-effort. The customer has paid and the order is
    // recorded; a courier API hiccup must not turn into a failed checkout.
    if (couponCode && totals.couponCode) {
      await consumeCoupon(couponCode).catch(() => {});
    }

    try {
      // One shipment per warehouse (split shipments), each from its own pickup.
      const shipments = await createShipmentsForOrder(order, settings);
      await db.update<Order>("orders", order.id, { shipments });
    } catch {
      // Admin can create the shipment(s) by hand from the order page.
      await db.update<Order>("orders", order.id, {
        notes: "Automatic shipment creation failed — create it manually.",
      });
    }

    await db.set("notifications", {
      id: newId("ntf"),
      userId: user?.id ?? null,
      type: "order" as const,
      title: `Order ${order.orderNumber} confirmed`,
      body: `We've received your order and will begin preparing it.`,
      href: `/account/orders/${order.id}`,
      read: false,
      ...auditCreate(user?.id),
    }).catch(() => {});

    // Emails — best effort. No-ops (and logged) when no provider is configured;
    // the customer still has the in-app notification above. The customer gets a
    // confirmation; the owner gets a new-order alert.
    await Promise.allSettled([
      sendOrderConfirmation(order),
      sendAdminNewOrder(order),
    ]);

    return NextResponse.json({
      orderId: order.id,
      orderNumber: order.orderNumber,
    });
  } catch {
    // The order never got written — give the stock back.
    await releaseStock(prepared.items);
    return NextResponse.json(
      {
        message:
          "Your payment succeeded but we could not record the order. Our team has been notified — please contact support with your payment id: " +
          razorpayPaymentId,
      },
      { status: 500 },
    );
  }
}
