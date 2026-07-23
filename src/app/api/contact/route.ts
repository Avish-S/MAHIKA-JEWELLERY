import { auditCreate, db, newId } from "@/services/db";
import { sendAdminContact } from "@/services/notify";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  name: z.string().min(1).max(80),
  email: z.email(),
  subject: z.string().min(1).max(120),
  message: z.string().min(10).max(2000),
});

/**
 * Contact form. Messages land in the notifications collection so the owner sees
 * them in admin; wiring an email provider later is a settings change.
 */
export async function POST(request: Request) {
  const parsed = schema.safeParse(await request.json().catch(() => null));

  if (!parsed.success) {
    return NextResponse.json(
      { message: "Please complete every field." },
      { status: 400 },
    );
  }

  const { name, email, subject, message } = parsed.data;

  await db.set("notifications", {
    id: newId("msg"),
    userId: null,
    type: "system" as const,
    title: `Enquiry: ${subject}`,
    body: `From ${name} <${email}>\n\n${message}`,
    read: false,
    ...auditCreate(),
  });

  // Alert the owner by email (best effort — the enquiry is already saved).
  await sendAdminContact({ name, email, subject, message }).catch(() => {});

  return NextResponse.json({
    message: "Thanks for reaching out — we'll reply within one working day.",
  });
}
