import { getProductsByIds } from "@/services/catalog";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ ids: z.array(z.string()).max(50) });

/** Hydrates client-held id lists (wishlist, compare) into full products. */
export async function POST(request: Request) {
  const payload = await request.json().catch(() => null);
  const parsed = schema.safeParse(payload);

  if (!parsed.success) {
    return NextResponse.json({ products: [] }, { status: 400 });
  }

  const products = await getProductsByIds(parsed.data.ids);
  return NextResponse.json({ products });
}
