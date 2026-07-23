import { db } from "@/services/db";
import { verifyWebhookSignature } from "@/services/payments";
import type { Order } from "@/types";
import { NextResponse } from "next/server";

/**
 * Razorpay webhook — the backstop for payments whose browser handler never ran
 * (tab closed, network dropped). It reconciles payment state; it does not create
 * orders, because the order body only exists in the checkout request.
 */
export async function POST(request: Request) {
  const signature = request.headers.get("x-razorpay-signature");
  if (!signature) {
    return NextResponse.json({ message: "Missing signature." }, { status: 400 });
  }

  // Must verify against the exact bytes received — parsing first would change
  // the payload and invalidate the HMAC.
  const raw = await request.text();

  if (!verifyWebhookSignature(raw, signature)) {
    return NextResponse.json({ message: "Invalid signature." }, { status: 401 });
  }

  const event = JSON.parse(raw) as {
    event: string;
    payload?: {
      payment?: { entity?: { id: string; order_id: string; status: string } };
    };
  };

  const payment = event.payload?.payment?.entity;
  if (!payment) return NextResponse.json({ ok: true });

  const orders = await db.list<Order>("orders");
  const order = orders.find((o) => o.payment.razorpayOrderId === payment.order_id);

  if (!order) {
    // The verify route may not have finished yet, or this is an abandoned
    // attempt. Either way there's nothing to reconcile.
    return NextResponse.json({ ok: true, note: "No matching order." });
  }

  if (event.event === "payment.failed" && order.payment.status !== "paid") {
    await db.update<Order>("orders", order.id, {
      payment: { ...order.payment, status: "failed" },
    });
  }

  if (event.event === "payment.captured" && order.payment.status !== "paid") {
    await db.update<Order>("orders", order.id, {
      payment: {
        ...order.payment,
        status: "paid",
        razorpayPaymentId: payment.id,
        verifiedAt: new Date().toISOString(),
      },
    });
  }

  return NextResponse.json({ ok: true });
}
