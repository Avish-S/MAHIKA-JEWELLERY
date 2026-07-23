import { isSupabaseAdminConfigured } from "@/lib/config";
import { generatePasswordReset } from "@/services/auth";
import { db } from "@/services/db";
import { sendPasswordResetEmail } from "@/services/notify";
import type { User } from "@/types";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({ email: z.email() });

/**
 * Sends a branded password-reset email.
 *
 * We generate the reset link with the Supabase admin API and deliver it through
 * our own Resend template (rather than Supabase's default email), so it matches
 * the brand. The response is deliberately identical whether or not the address
 * exists — revealing that would leak which emails are registered.
 */
export async function POST(request: Request) {
  const generic = NextResponse.json({
    message: "If that email has an account, a reset link is on its way.",
  });

  if (!isSupabaseAdminConfigured) {
    return NextResponse.json(
      { message: "Password reset is unavailable right now." },
      { status: 503 },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { message: "Please enter a valid email address." },
      { status: 400 },
    );
  }

  const { email } = parsed.data;

  try {
    const link = await generatePasswordReset(email);
    const users = await db.list<User>("users");
    const user = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase(),
    );
    await sendPasswordResetEmail(email, user?.name ?? "", link);
  } catch {
    // generateLink throws for unknown emails — swallow so the response stays
    // identical and doesn't leak account existence.
  }

  return generic;
}
