import { auditCreate, db, newId } from "@/services/db";
import { sendAdminNewsletter } from "@/services/notify";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ email: z.email() });

/**
 * Newsletter signup. Stored as a notification-style record so the owner can see
 * subscribers in admin; wiring an email provider is a settings change, not a
 * code change (Spec Doc 3B §Notification System).
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const { email } = parsed.data;

  const existing = await db.list<{ id: string; body: string; type: string }>(
    "notifications",
  );
  if (existing.some((n) => n.type === "offer" && n.body === email)) {
    return NextResponse.json({ message: "You're already on the list." });
  }

  await db.set("notifications", {
    id: newId("sub"),
    userId: null,
    type: "offer" as const,
    title: "Newsletter subscription",
    body: email,
    read: false,
    ...auditCreate(),
  });

  await sendAdminNewsletter(email).catch(() => {});

  return NextResponse.json({ message: "You're on the list. Welcome to Mahika." });
}
