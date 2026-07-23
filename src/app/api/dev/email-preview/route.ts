import { getSettings } from "@/services/cms";
import { renderOrderConfirmation } from "@/services/notify";
import type { Order } from "@/types";
import { NextResponse } from "next/server";

/**
 * Renders a transactional email in the browser for design review — using a
 * representative sample order, never real customer data. Disabled in
 * production. Handy for the owner to see how emails look before going live.
 *
 * GET /api/dev/email-preview?type=order
 */
export async function GET() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json({ message: "Not available." }, { status: 404 });
  }

  const settings = await getSettings();
  const now = new Date().toISOString();

  const sample: Order = {
    id: "sample",
    orderNumber: "MHK202600042",
    userId: null,
    email: "ananya@example.com",
    phone: "+91 98765 43210",
    items: [
      {
        productId: "p1",
        title: "Kundan Emerald Necklace Set",
        image: "",
        sku: "MHK-0001",
        price: 645000,
        quantity: 1,
        gstRate: 3,
      },
      {
        productId: "p2",
        title: "Polki Pearl Drop Earrings",
        image: "",
        sku: "MHK-0002",
        price: 325000,
        quantity: 1,
        gstRate: 3,
      },
    ],
    totals: {
      subtotal: 970000,
      discount: 50000,
      taxable: 892233,
      gst: 27767,
      shipping: 0,
      handling: 0,
      total: 920000,
      couponCode: "FESTIVE500",
    },
    address: {
      id: "a1",
      label: "Home",
      fullName: "Ananya Iyer",
      phone: "+91 98765 43210",
      line1: "12 Carter Road, Bandra West",
      city: "Mumbai",
      state: "Maharashtra",
      pincode: "400050",
      isDefault: true,
    },
    status: "confirmed",
    timeline: [{ status: "confirmed", at: now }],
    payment: { provider: "razorpay", status: "paid", verifiedAt: now },
    shipments: [
      {
        id: "shp1",
        warehouseId: "wh_assam",
        warehouseName: "Assam Warehouse",
        pickupNickname: "Assam",
        items: [{ productId: "p1", quantity: 1 }],
        provider: "mock",
        status: "confirmed",
      },
    ],
    archived: false,
    createdAt: now,
    updatedAt: now,
  };

  const html = renderOrderConfirmation(sample, settings);
  return new NextResponse(html, {
    headers: { "Content-Type": "text/html; charset=utf-8" },
  });
}
