import { isAdmin } from "@/services/auth";
import { db } from "@/services/db";
import type { Order } from "@/types";
import { NextResponse } from "next/server";

/** Escapes a value for CSV — quotes, commas and newlines all need handling. */
function csvCell(value: unknown) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Orders export (Spec Doc 1B §Orders: "Export CSV"). */
export async function GET() {
  if (!(await isAdmin())) {
    return NextResponse.json({ message: "Not authorised." }, { status: 403 });
  }

  const orders = (await db.list<Order>("orders")).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  );

  const headers = [
    "Order Number",
    "Date",
    "Status",
    "Payment Status",
    "Customer",
    "Email",
    "Phone",
    "Items",
    "Subtotal",
    "Discount",
    "Coupon",
    "GST",
    "Shipping",
    "Total",
    "City",
    "State",
    "Pincode",
    "AWB",
  ];

  const rows = orders.map((o) =>
    [
      o.orderNumber,
      o.createdAt,
      o.status,
      o.payment.status,
      o.address.fullName,
      o.email,
      o.phone,
      o.items.map((i) => `${i.title} x${i.quantity}`).join("; "),
      (o.totals.subtotal / 100).toFixed(2),
      (o.totals.discount / 100).toFixed(2),
      o.totals.couponCode ?? "",
      (o.totals.gst / 100).toFixed(2),
      (o.totals.shipping / 100).toFixed(2),
      (o.totals.total / 100).toFixed(2),
      o.address.city,
      o.address.state,
      o.address.pincode,
      o.shipments.map((s) => s.awb).filter(Boolean).join(" | "),
    ].map(csvCell),
  );

  const csv = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
  const date = new Date().toISOString().slice(0, 10);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="mahika-orders-${date}.csv"`,
    },
  });
}
