import { isSupabaseAdminConfigured } from "@/lib/config";
import { signInWithAccessToken } from "@/services/auth";
import { sendWelcomeEmail } from "@/services/notify";
import { NextResponse } from "next/server";
import { z } from "zod";

const schema = z.object({
  accessToken: z.string().min(1),
  name: z.string().max(80).optional(),
});

/**
 * Exchanges a verified Supabase access token for an httpOnly session cookie.
 *
 * The browser signs in with Supabase Auth (email/password or Google), then
 * posts the resulting access token here. We verify it server-side with the
 * service-role client — the client never receives or controls the session — and
 * derive the role from the verified email. On a first sign-up we send the
 * welcome email.
 */
export async function POST(request: Request) {
  if (!isSupabaseAdminConfigured) {
    return NextResponse.json(
      { message: "Supabase Auth is not configured on the server." },
      { status: 503 },
    );
  }

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }

  try {
    const result = await signInWithAccessToken(
      parsed.data.accessToken,
      parsed.data.name,
    );

    if (!result.ok) {
      return NextResponse.json({ message: result.error }, { status: 401 });
    }

    const { isNewUser, user } = result;

    if (isNewUser) {
      // Best effort — never fail sign-up on a mail hiccup.
      await sendWelcomeEmail(user.email, user.name).catch(() => {});
    }

    const isAdminUser = user.role === "admin" || user.role === "staff";
    return NextResponse.json({
      ok: true,
      redirect: isAdminUser ? "/admin" : "/account",
      role: user.role,
    });
  } catch {
    // Invalid/expired token, or a Supabase outage.
    return NextResponse.json(
      { message: "Could not verify your sign-in. Please try again." },
      { status: 401 },
    );
  }
}
