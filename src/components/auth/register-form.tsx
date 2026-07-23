"use client";

import { registerAction, type AuthState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { AlertCircle } from "lucide-react";
import * as React from "react";

const initial: AuthState = {};

export function RegisterForm() {
  const [state, action, pending] = React.useActionState(registerAction, initial);

  return (
    <form action={action} className="flex flex-col gap-4">
      {state.error && (
        <p
          role="alert"
          className="flex items-start gap-2 border border-[--color-danger]/30 bg-[--color-danger]/8 px-3 py-2.5 text-[11px] text-[--color-danger]"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}

      <Field label="Name" htmlFor="name" required error={state.fieldErrors?.name?.[0]}>
        <Input
          id="name"
          name="name"
          autoComplete="name"
          required
          invalid={Boolean(state.fieldErrors?.name)}
        />
      </Field>

      <Field label="Email" htmlFor="email" required error={state.fieldErrors?.email?.[0]}>
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          invalid={Boolean(state.fieldErrors?.email)}
        />
      </Field>

      <Field
        label="Password"
        htmlFor="password"
        required
        hint="At least 8 characters, with a letter and a number"
        error={state.fieldErrors?.password?.[0]}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          invalid={Boolean(state.fieldErrors?.password)}
        />
      </Field>

      <Field
        label="Confirm password"
        htmlFor="confirm"
        required
        error={state.fieldErrors?.confirm?.[0]}
      >
        <Input
          id="confirm"
          name="confirm"
          type="password"
          autoComplete="new-password"
          required
          invalid={Boolean(state.fieldErrors?.confirm)}
        />
      </Field>

      <Button type="submit" loading={pending} size="lg" className="mt-1 w-full">
        Create Account
      </Button>
    </form>
  );
}
