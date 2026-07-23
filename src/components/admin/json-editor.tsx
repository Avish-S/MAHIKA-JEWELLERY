"use client";

import type { ActionState } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { AlertCircle, Check } from "lucide-react";
import * as React from "react";

/**
 * Structured JSON editor with live validation.
 *
 * Navigation and footer trees are arbitrarily nested, and a bespoke tree builder
 * would be a lot of surface for something edited a few times a year. This keeps
 * the shape honest: it validates as you type and refuses to submit invalid JSON,
 * so the worst case is a message rather than a broken menu.
 */
export function JsonEditor({
  action,
  name,
  value,
  hint,
  submitLabel,
}: {
  action: (state: ActionState, formData: FormData) => Promise<ActionState>;
  name: string;
  value: unknown;
  hint?: string;
  submitLabel: string;
}) {
  const [state, formAction, pending] = React.useActionState(action, {});
  const [text, setText] = React.useState(() => JSON.stringify(value, null, 2));
  const [parseError, setParseError] = React.useState<string | null>(null);

  // Re-sync from the server after a save, without clobbering what the user is
  // typing. Adjusting during render on a changed prop avoids the extra paint an
  // effect would cause.
  const [lastValue, setLastValue] = React.useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setText(JSON.stringify(value, null, 2));
    setParseError(null);
  }

  function onChange(next: string) {
    setText(next);
    try {
      JSON.parse(next);
      setParseError(null);
    } catch (error) {
      setParseError((error as Error).message);
    }
  }

  function format() {
    try {
      setText(JSON.stringify(JSON.parse(text), null, 2));
      setParseError(null);
    } catch {
      // Nothing to format if it doesn't parse; the error is already shown.
    }
  }

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name={name} value={text} />

      {hint && (
        <p className="font-mono text-[9px] leading-relaxed text-muted">{hint}</p>
      )}

      <textarea
        value={text}
        onChange={(e) => onChange(e.target.value)}
        spellCheck={false}
        aria-label={`${name} JSON`}
        aria-invalid={Boolean(parseError)}
        className={`min-h-80 w-full resize-y rounded-[2px] border bg-beige-50 p-3 font-mono text-[10px] leading-relaxed text-ink outline-none transition-colors ${
          parseError
            ? "border-[--color-danger]"
            : "border-line focus:border-green-700"
        }`}
      />

      {parseError && (
        <p
          role="alert"
          className="flex items-start gap-2 text-[10px] text-[--color-danger]"
        >
          <AlertCircle className="mt-px h-3 w-3 shrink-0" aria-hidden />
          {parseError}
        </p>
      )}

      {state.error && (
        <p role="alert" className="text-[10px] text-[--color-danger]">
          {state.error}
        </p>
      )}

      {state.ok && !parseError && (
        <p className="flex items-center gap-1.5 text-[10px] text-green-600">
          <Check className="h-3 w-3" aria-hidden />
          Saved — the storefront is updated.
        </p>
      )}

      <div className="flex items-center justify-end gap-2">
        <Button type="button" size="sm" variant="ghost" onClick={format}>
          Format
        </Button>
        <Button
          type="submit"
          size="sm"
          loading={pending}
          disabled={Boolean(parseError)}
        >
          {submitLabel}
        </Button>
      </div>
    </form>
  );
}
