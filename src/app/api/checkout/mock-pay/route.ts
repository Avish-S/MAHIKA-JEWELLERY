import { mockSignature, razorpayConfigured } from "@/services/payments";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ orderId: z.string().min(1) });

/**
 * Stands in for the Razorpay checkout widget when no keys are configured, so
 * the full verify → reserve stock → create order path can be exercised.
 *
 * Hard-refused whenever real keys exist or we're in production — this endpoint
 * mints a valid signature, so it must never be reachable on a live store.
 */
export async function POST(request: Request) {
  if (razorpayConfigured || process.env.NODE_ENV === "production") {
    return NextResponse.json({ message: "Not available." }, { status: 404 });
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  const { orderId } = parsed.data;
  const paymentId = `pay_mock_${Date.now().toString(36)}`;

  return NextResponse.json({
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: mockSignature(orderId, paymentId),
  });
}
