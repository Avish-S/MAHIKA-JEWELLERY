"use server";

import { getCurrentUser, isAdmin } from "@/services/auth";
import { getSettings } from "@/services/cms";
import { auditCreate, auditUpdate, db, newId } from "@/services/db";
import { releaseStock } from "@/services/orders";
import { refundPayment } from "@/services/payments";
import type { Order, ReturnRequest, ReturnStatus } from "@/types";
import { revalidatePath } from "next/cache";
import { z } from "zod";

/** Returns workflow (Spec Doc 1B §Returns, Doc 3B §Business Rules). */

export interface ReturnState {
  ok?: boolean;
  error?: string;
}

const requestSchema = z.object({
  orderId: z.string().min(1),
  reason: z.string().min(10, { error: "Tell us a little more (10+ characters)." }),
});

/** Customer-initiated return request. */
export async function requestReturnAction(
  _prev: ReturnState,
  formData: FormData,
): Promise<ReturnState> {
  const parsed = requestSchema.safeParse({
    orderId: formData.get("orderId"),
    reason: formData.get("reason"),
  });

  if (!parsed.success) {
    return { error: z.flattenError(parsed.error).fieldErrors.reason?.[0] };
  }

  const { orderId, reason } = parsed.data;

  const user = await getCurrentUser();
  const order = await db.get<Order>("orders", orderId);

  if (!order) return { error: "Order not found." };

  // Guests order by email, so ownership can't rely on userId alone.
  if (order.userId && order.userId !== user?.id) {
    return { error: "That isn't your order." };
  }

  if (order.status !== "delivered") {
    return { error: "You can request a return once the order has been delivered." };
  }

  const settings = await getSettings();
  const delivered = order.timeline.find((e) => e.status === "delivered");
  const deliveredAt = delivered ? new Date(delivered.at).getTime() : Date.now();
  const daysSince = (Date.now() - deliveredAt) / 86_400_000;

  if (daysSince > settings.returns.windowDays) {
    return {
      error: `The ${settings.returns.windowDays}-day return window for this order has closed.`,
    };
  }

  const existing = (await db.list<ReturnRequest>("returns")).find(
    (r) => r.orderId === orderId && r.status !== "rejected",
  );
  if (existing) {
    return { error: "A return request for this order is already in progress." };
  }

  const request: ReturnRequest = {
    id: newId("ret"),
    orderId,
    userId: order.userId,
    items: order.items.map((i) => ({
      productId: i.productId,
      variantId: i.variantId,
      quantity: i.quantity,
    })),
    reason,
    status: "requested",
    timeline: [{ status: "requested", at: new Date().toISOString() }],
    ...auditCreate(user?.id),
  };

  await db.set("returns", request);

  await db.set("notifications", {
    id: newId("ntf"),
    userId: order.userId,
    type: "return" as const,
    title: `Return requested for ${order.orderNumber}`,
    body: "We've received your request and will review it shortly.",
    href: `/order/${order.id}`,
    read: false,
    ...auditCreate(user?.id),
  });

  revalidatePath(`/order/${orderId}`);
  revalidatePath("/account");
  return { ok: true };
}

async function requireStaff() {
  if (!(await isAdmin())) throw new Error("Not authorised.");
  return (await getCurrentUser())!;
}

/**
 * Admin moves a return through its lifecycle.
 *
 * Two side effects are deliberately tied to specific transitions:
 *  - `refunded`  → issue the refund and put stock back
 *  - `rejected`  → nothing returns to inventory
 * Stock is restored exactly once, at refund, because that is the point the goods
 * are back with us and the money has gone out.
 */
export async function updateReturnAction(formData: FormData) {
  const user = await requireStaff();

  const id = String(formData.get("id"));
  const status = String(formData.get("status")) as ReturnStatus;
  const note = String(formData.get("note") ?? "");

  const request = await db.get<ReturnRequest>("returns", id);
  if (!request) return;

  const order = await db.get<Order>("orders", request.orderId);
  if (!order) return;

  const patch: Partial<ReturnRequest> = {
    status,
    adminNote: note || request.adminNote,
    timeline: [
      ...request.timeline,
      { status, at: new Date().toISOString(), note: note || undefined },
    ],
    ...auditUpdate(),
  };

  if (status === "refunded" && request.status !== "refunded") {
    const amount = order.totals.total;

    if (order.payment.razorpayPaymentId) {
      try {
        await refundPayment(order.payment.razorpayPaymentId, amount);
      } catch (error) {
        // Surface it rather than marking a refund that never happened.
        throw new Error(
          `Refund failed at the gateway: ${(error as Error).message}. The return was not marked refunded.`,
        );
      }
    }

    await releaseStock(order.items, "return", `Return for ${order.orderNumber}`);

    await db.update<Order>("orders", order.id, {
      status: "returned",
      payment: { ...order.payment, status: "refunded" },
      timeline: [
        ...order.timeline,
        {
          status: "returned" as const,
          at: new Date().toISOString(),
          note: "Return refunded and inventory restored.",
        },
      ],
      ...auditUpdate(),
    });

    patch.refundAmount = amount;
  }

  await db.update<ReturnRequest>("returns", id, patch);

  await db.set("audit_logs", {
    id: newId("log"),
    userId: user.id,
    action: "return.update",
    target: id,
    detail: status,
    at: new Date().toISOString(),
  } as never);

  revalidatePath("/admin/returns");
  revalidatePath(`/admin/orders/${order.id}`);
}
