"use client";

import { useStore } from "@/components/providers/store";
import { OrderSummary } from "@/components/cart/order-summary";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/input";
import { Container, EmptyState, Skeleton } from "@/components/ui/primitives";
import { useCart } from "@/hooks/use-cart";
import { formatINR } from "@/lib/utils";
import type { Address } from "@/types";
import { AlertCircle, Lock, ShoppingBag, TriangleAlert } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";

const STATES = [
  "Andhra Pradesh", "Assam", "Bihar", "Chhattisgarh", "Delhi", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Odisha", "Punjab", "Rajasthan", "Tamil Nadu",
  "Telangana", "Uttar Pradesh", "Uttarakhand", "West Bengal",
];

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export function CheckoutView({
  provider,
  user,
}: {
  provider: "razorpay" | "mock";
  user: { name: string; email: string; phone: string; addresses: Address[] } | null;
}) {
  const router = useRouter();
  const { cart, clearCart } = useStore();
  const [coupon, setCoupon] = React.useState("");
  const { data, loading, empty } = useCart(coupon || undefined);

  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");

  const defaultAddress = user?.addresses.find((a) => a.isDefault);

  if (empty) {
    return (
      <Container className="py-8">
        <EmptyState
          icon={ShoppingBag}
          title="Your bag is empty"
          description="Add something you love before checking out."
          action={
            <Button asChild>
              <Link href="/catalogue">Browse the catalogue</Link>
            </Button>
          }
        />
      </Container>
    );
  }

  if (loading && !data) {
    return (
      <Container className="grid grid-cols-1 gap-6 py-8 lg:grid-cols-[1fr_360px]">
        <Skeleton className="h-96 w-full" />
        <Skeleton className="h-80 w-full" />
      </Container>
    );
  }

  if (!data) return null;

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setBusy(true);

    const form = new FormData(event.currentTarget);
    const address = {
      fullName: String(form.get("fullName")),
      phone: String(form.get("phone")),
      line1: String(form.get("line1")),
      line2: String(form.get("line2") ?? ""),
      city: String(form.get("city")),
      state: String(form.get("state")),
      pincode: String(form.get("pincode")),
    };
    const email = String(form.get("email"));

    try {
      // 1. Price the cart and open a payment order, server-side.
      const createRes = await fetch("/api/checkout/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lines: cart,
          couponCode: coupon || null,
          pincode: address.pincode,
        }),
      });

      const created = await createRes.json();
      if (!createRes.ok) throw new Error(created.message ?? "Could not start checkout.");

      const finish = async (payment: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        const verifyRes = await fetch("/api/checkout/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            razorpayOrderId: payment.razorpay_order_id,
            razorpayPaymentId: payment.razorpay_payment_id,
            razorpaySignature: payment.razorpay_signature,
            email,
            address,
            lines: cart,
            couponCode: coupon || null,
            shippingAmount: created.totals.shipping,
          }),
        });

        const verified = await verifyRes.json();
        if (!verifyRes.ok) throw new Error(verified.message ?? "Payment verification failed.");

        clearCart();
        router.push(`/order/${verified.orderId}`);
      };

      // 2. Mock mode completes the same verify path without a gateway, so the
      // whole flow is testable before Razorpay keys exist.
      if (created.provider === "mock") {
        const mockRes = await fetch("/api/checkout/mock-pay", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderId: created.orderId }),
        });
        const mock = await mockRes.json();
        if (!mockRes.ok) throw new Error(mock.message ?? "Mock payment failed.");
        await finish(mock);
        return;
      }

      // 3. Real Razorpay checkout.
      await loadRazorpay();
      if (!window.Razorpay) throw new Error("Could not load the payment gateway.");

      const rzp = new window.Razorpay({
        key: created.keyId,
        amount: created.amount,
        currency: created.currency,
        name: created.brand,
        description: `Order payment`,
        order_id: created.orderId,
        prefill: {
          name: address.fullName,
          email,
          contact: address.phone,
        },
        theme: { color: "#0e3b2c" },
        handler: (payment: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          finish(payment).catch((e) => {
            setError((e as Error).message);
            setBusy(false);
          });
        },
        modal: {
          ondismiss: () => {
            setBusy(false);
            setError("Payment was cancelled. Your bag is intact.");
          },
        },
      });

      rzp.open();
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <Container className="py-8">
      {provider === "mock" && (
        <p className="mb-4 flex items-start gap-2 border border-gold-500/40 bg-gold-500/8 px-4 py-3 text-[11px] leading-relaxed text-green-900">
          <TriangleAlert className="mt-px h-3.5 w-3.5 shrink-0 text-gold-600" aria-hidden />
          <span>
            <strong>Test mode.</strong> Razorpay keys aren&apos;t configured, so this
            checkout simulates a successful payment. It still verifies a signature,
            deducts stock atomically and creates a real order — add{" "}
            <code className="font-mono text-[10px]">RAZORPAY_KEY_ID</code> and{" "}
            <code className="font-mono text-[10px]">RAZORPAY_KEY_SECRET</code> to take
            live payments.
          </span>
        </p>
      )}

      {data.removed.length > 0 && (
        <p className="mb-4 flex items-start gap-2 border border-[--color-warning]/40 bg-[--color-warning]/8 px-4 py-3 text-[11px] text-green-900">
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0 text-[--color-warning]" aria-hidden />
          Some items were removed from your bag because they are no longer available.
        </p>
      )}

      <form
        onSubmit={onSubmit}
        className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[1fr_360px]"
      >
        <div className="flex flex-col gap-4">
          <section className="border border-line bg-beige-50 p-5">
            <h2 className="mb-4 text-lg text-green-900">Contact</h2>
            <Field label="Email" htmlFor="email" required>
              <Input
                id="email"
                name="email"
                type="email"
                required
                defaultValue={user?.email}
                autoComplete="email"
              />
            </Field>
          </section>

          <section className="border border-line bg-beige-50 p-5">
            <h2 className="mb-4 text-lg text-green-900">Shipping address</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="fullName" required>
                <Input
                  id="fullName"
                  name="fullName"
                  required
                  defaultValue={defaultAddress?.fullName ?? user?.name}
                  autoComplete="name"
                />
              </Field>

              <Field label="Phone" htmlFor="phone" required>
                <Input
                  id="phone"
                  name="phone"
                  type="tel"
                  required
                  pattern="[0-9+\-\s]{10,15}"
                  defaultValue={defaultAddress?.phone ?? user?.phone}
                  autoComplete="tel"
                />
              </Field>

              <Field label="Address" htmlFor="line1" required className="sm:col-span-2">
                <Input
                  id="line1"
                  name="line1"
                  required
                  defaultValue={defaultAddress?.line1}
                  placeholder="House / flat, street"
                  autoComplete="address-line1"
                />
              </Field>

              <Field label="Landmark / area" htmlFor="line2" className="sm:col-span-2">
                <Input
                  id="line2"
                  name="line2"
                  defaultValue={defaultAddress?.line2}
                  autoComplete="address-line2"
                />
              </Field>

              <Field label="City" htmlFor="city" required>
                <Input
                  id="city"
                  name="city"
                  required
                  defaultValue={defaultAddress?.city}
                  autoComplete="address-level2"
                />
              </Field>

              <Field label="State" htmlFor="state" required>
                <Select
                  id="state"
                  name="state"
                  required
                  defaultValue={defaultAddress?.state ?? ""}
                >
                  <option value="" disabled>
                    Choose a state
                  </option>
                  {STATES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field
                label="PIN code"
                htmlFor="pincode"
                required
                hint="Used to calculate delivery"
              >
                <Input
                  id="pincode"
                  name="pincode"
                  required
                  inputMode="numeric"
                  pattern="\d{6}"
                  maxLength={6}
                  defaultValue={defaultAddress?.pincode}
                  autoComplete="postal-code"
                />
              </Field>
            </div>
          </section>

          {/* Order review */}
          <section className="border border-line bg-beige-50 p-5">
            <h2 className="mb-4 text-lg text-green-900">Your bag</h2>
            <ul className="flex flex-col gap-3">
              {data.lines.map((line) => (
                <li
                  key={`${line.productId}-${line.variantId ?? ""}`}
                  className="flex items-center gap-3"
                >
                  <span className="relative h-14 w-12 shrink-0 overflow-hidden bg-beige-300">
                    {line.image && (
                      <Image
                        src={line.image}
                        alt=""
                        fill
                        sizes="48px"
                        className="object-cover"
                      />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[11px] text-green-900">
                      {line.title}
                    </span>
                    <span className="block text-[10px] text-muted">
                      Qty {line.quantity} · {formatINR(line.unitPrice)}
                    </span>
                  </span>
                  <span className="shrink-0 text-[11px] text-green-800">
                    {formatINR(line.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="lg:sticky lg:top-40">
          <OrderSummary
            totals={data.totals}
            couponInput={coupon}
            onCoupon={setCoupon}
            couponError={data.couponError}
            freeShippingThreshold={data.freeShippingThreshold}
          >
            {error && (
              <p
                role="alert"
                className="flex items-start gap-2 border border-[--color-danger]/30 bg-[--color-danger]/8 px-3 py-2.5 text-[10px] text-[--color-danger]"
              >
                <AlertCircle className="mt-px h-3 w-3 shrink-0" aria-hidden />
                {error}
              </p>
            )}

            <Button type="submit" size="lg" loading={busy} className="w-full">
              <Lock className="h-3.5 w-3.5" aria-hidden />
              Pay {formatINR(data.totals.total)}
            </Button>

            <p className="text-center text-[9px] leading-relaxed text-muted">
              Shipping is confirmed against your PIN code before payment. Prices
              include GST.
            </p>
          </OrderSummary>
        </div>
      </form>
    </Container>
  );
}

/** Loads the Razorpay checkout script once, on demand. */
function loadRazorpay() {
  return new Promise<void>((resolve, reject) => {
    if (window.Razorpay) return resolve();

    const existing = document.querySelector<HTMLScriptElement>("#razorpay-sdk");
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Razorpay.")));
      return;
    }

    const script = document.createElement("script");
    script.id = "razorpay-sdk";
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Razorpay."));
    document.body.appendChild(script);
  });
}
