import { auditCreate, db, newId } from "@/services/db";
import type { Review } from "@/types";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  name: z.string().min(1).max(60),
  title: z.string().max(80).optional().nullable(),
  body: z.string().min(10).max(1000),
});

/**
 * Submit a review. Held for moderation by default — an unmoderated review form
 * on a public store is a spam vector, and the spec gives admin approval control.
 */
export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Please complete every required field." },
      { status: 400 },
    );
  }

  const { productId, rating, name, title, body } = parsed.data;

  const product = await db.get("products", productId);
  if (!product) {
    return NextResponse.json({ message: "Product not found." }, { status: 404 });
  }

  const review: Review = {
    id: newId("rev"),
    productId,
    userId: null,
    name,
    rating,
    title: title ?? undefined,
    body,
    approved: false,
    verifiedPurchase: false,
    ...auditCreate(),
  };

  await db.set("reviews", review);

  return NextResponse.json({
    message: "Review submitted for approval.",
  });
}
