"use server";

import {
  destroySession,
  ensureAdminUser,
  registerLocal,
  signInLocal,
} from "@/services/auth";
import { sendWelcomeEmail } from "@/services/notify";
import { redirect } from "next/navigation";
import { z } from "zod";

export interface AuthState {
  error?: string;
  fieldErrors?: Record<string, string[]>;
}

const loginSchema = z.object({
  email: z.email({ error: "Enter a valid email address." }),
  password: z.string().min(1, { error: "Enter your password." }),
});

export async function loginAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  // Bootstraps the admin account from env on first login attempt, so a fresh
  // install has a way in without a seed script.
  await ensureAdminUser();

  const result = await signInLocal(parsed.data.email, parsed.data.password);
  if (!result.ok) return { error: result.error };

  const next = String(formData.get("next") ?? "");
  const isAdminUser = result.user.role === "admin" || result.user.role === "staff";

  // Only follow `next` when it is a path on this site — an absolute URL here
  // would turn the login form into an open redirect.
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : null;

  redirect(safeNext ?? (isAdminUser ? "/admin" : "/account"));
}

const registerSchema = z
  .object({
    name: z.string().min(2, { error: "Enter your name." }).trim(),
    email: z.email({ error: "Enter a valid email address." }),
    password: z
      .string()
      .min(8, { error: "Use at least 8 characters." })
      .regex(/[a-zA-Z]/, { error: "Include at least one letter." })
      .regex(/[0-9]/, { error: "Include at least one number." }),
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    error: "Passwords do not match.",
    path: ["confirm"],
  });

export async function registerAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const parsed = registerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirm: formData.get("confirm"),
  });

  if (!parsed.success) {
    return { fieldErrors: z.flattenError(parsed.error).fieldErrors };
  }

  const result = await registerLocal(
    parsed.data.name,
    parsed.data.email,
    parsed.data.password,
  );

  if (!result.ok) return { error: result.error };

  // Welcome email — best effort, before the redirect (which throws).
  await sendWelcomeEmail(result.user.email, result.user.name).catch(() => {});

  redirect("/account");
}

export async function logoutAction() {
  await destroySession();
  redirect("/");
}
