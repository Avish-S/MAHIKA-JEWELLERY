"use client";

import { requestReturnAction, type ReturnState } from "@/app/actions/returns";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/input";
import { AlertCircle, Check, Undo2 } from "lucide-react";
import * as React from "react";

const initial: ReturnState = {};

export function ReturnRequest({
  orderId,
  windowDays,
  existingStatus,
}: {
  orderId: string;
  windowDays: number;
  existingStatus?: string;
}) {
  const [state, action, pending] = React.useActionState(requestReturnAction, initial);
  const [open, setOpen] = React.useState(false);

  if (existingStatus) {
    return (
      <div className="flex items-center gap-2.5 border border-line bg-beige-50 p-4">
        <Undo2 className="h-3.5 w-3.5 shrink-0 text-green-700" aria-hidden />
        <p className="text-[11px] text-ink-soft">
          Return status:{" "}
          <strong className="font-medium capitalize text-green-900">
            {existingStatus.replace(/_/g, " ")}
          </strong>
        </p>
      </div>
    );
  }

  if (state.ok) {
    return (
      <p className="flex items-center gap-2 border border-green-200 bg-green-50 px-4 py-3 text-[11px] text-green-700">
        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden />
        Return requested. We&apos;ll review it and be in touch shortly.
      </p>
    );
  }

  if (!open) {
    return (
      <Button variant="outline" size="sm" onClick={() => setOpen(true)}>
        <Undo2 className="h-3 w-3" aria-hidden />
        Request a return
      </Button>
    );
  }

  return (
    <form action={action} className="flex flex-col gap-3 border border-line bg-beige-50 p-4">
      <input type="hidden" name="orderId" value={orderId} />

      <p className="text-[11px] text-muted">
        Returns are accepted within {windowDays} days of delivery for unworn items in
        their original packaging.
      </p>

      {state.error && (
        <p
          role="alert"
          className="flex items-start gap-2 text-[11px] text-[--color-danger]"
        >
          <AlertCircle className="mt-px h-3 w-3 shrink-0" aria-hidden />
          {state.error}
        </p>
      )}

      <Field label="Why are you returning this?" htmlFor="reason" required>
        <Textarea
          id="reason"
          name="reason"
          required
          minLength={10}
          className="min-h-20"
          placeholder="Tell us what went wrong"
        />
      </Field>

      <div className="flex justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={pending}>
          Submit Request
        </Button>
      </div>
    </form>
  );
}
