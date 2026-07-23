import "server-only";

import crypto from "node:crypto";

/**
 * Razorpay integration (Spec Doc 3B §Razorpay Integration).
 *
 * When keys are absent the provider runs in `mock` mode: it fabricates an order
 * id locally and self-signs, so the whole checkout → verify → stock-deduct →
 * order-created path is exercisable before any account exists. Mock mode is
 * refused in production — see `assertPaymentsSafe`.
 */

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

export const razorpayConfigured = Boolean(KEY_ID && KEY_SECRET);
export const paymentProvider: "razorpay" | "mock" = razorpayConfigured
  ? "razorpay"
  : "mock";

export const publicKeyId = KEY_ID ?? null;

/** Guards against shipping a store that takes fake payments. */
export function assertPaymentsSafe() {
  if (process.env.NODE_ENV === "production" && !razorpayConfigured) {
    throw new Error(
      "Razorpay is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET, " +
        "or turn off payments in Admin → Settings to run as a catalogue.",
    );
  }
}

export interface ProviderOrder {
  id: string;
  amount: number;
  currency: string;
}

/** Creates the provider-side order. Amount is in paise. */
export async function createPaymentOrder(
  amount: number,
  receipt: string,
): Promise<ProviderOrder> {
  if (!razorpayConfigured) {
    return { id: `order_mock_${receipt}`, amount, currency: "INR" };
  }

  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString("base64")}`,
    },
    body: JSON.stringify({ amount, currency: "INR", receipt, payment_capture: 1 }),
  });

  if (!res.ok) {
    const detail = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${detail}`);
  }

  const data = (await res.json()) as ProviderOrder;
  return data;
}

/**
 * Verifies the payment signature.
 *
 * This is the security boundary of the whole checkout: the browser tells us a
 * payment succeeded, and only this HMAC proves it. Never create an order or
 * deduct stock without it (Spec Doc 3B).
 */
export function verifyPaymentSignature({
  orderId,
  paymentId,
  signature,
}: {
  orderId: string;
  paymentId: string;
  signature: string;
}) {
  if (!razorpayConfigured) {
    // Mock mode signs with the dev secret so the same verification path runs.
    return signature === mockSignature(orderId, paymentId);
  }

  const expected = crypto
    .createHmac("sha256", KEY_SECRET!)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(signature);

  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function mockSignature(orderId: string, paymentId: string) {
  return crypto
    .createHmac("sha256", "mock-secret")
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
}

/** Refund a captured payment (Spec Doc 1B §Returns: refund after inspection). */
export async function refundPayment(paymentId: string, amount?: number) {
  if (!razorpayConfigured) {
    return { id: `rfnd_mock_${paymentId}`, status: "processed" };
  }

  const res = await fetch(`https://api.razorpay.com/v1/payments/${paymentId}/refund`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Basic ${Buffer.from(`${KEY_ID}:${KEY_SECRET}`).toString("base64")}`,
    },
    body: JSON.stringify(amount ? { amount } : {}),
  });

  if (!res.ok) {
    throw new Error(`Refund failed (${res.status}): ${await res.text()}`);
  }

  return res.json();
}

/** Verifies a Razorpay webhook payload. */
export function verifyWebhookSignature(rawBody: string, signature: string) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) return false;

  const expected = crypto
    .createHmac("sha256", secret)
    .update(rawBody)
    .digest("hex");

  const a = Buffer.from(expected);
  const b = Buffer.from(signature);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
