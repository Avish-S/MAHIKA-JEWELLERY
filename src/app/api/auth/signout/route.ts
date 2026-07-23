import { destroySession } from "@/services/auth";
import { NextResponse } from "next/server";

/** Clears the session cookie. The client separately signs out of Supabase. */
export async function POST() {
  await destroySession();
  return NextResponse.json({ ok: true });
}
