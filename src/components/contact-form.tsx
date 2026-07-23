"use client";

import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { AlertCircle, Check } from "lucide-react";
import * as React from "react";

export function ContactForm() {
  const [status, setStatus] = React.useState<"idle" | "sending" | "done" | "error">(
    "idle",
  );
  const [message, setMessage] = React.useState("");
  const formRef = React.useRef<HTMLFormElement>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("sending");

    const form = new FormData(event.currentTarget);

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: form.get("name"),
          email: form.get("email"),
          subject: form.get("subject"),
          message: form.get("message"),
        }),
      });

      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? "Could not send your message.");

      setStatus("done");
      setMessage(data.message ?? "Thanks — we'll be in touch.");
      formRef.current?.reset();
    } catch (error) {
      setStatus("error");
      setMessage((error as Error).message);
    }
  }

  if (status === "done") {
    return (
      <p className="flex items-start gap-2 border border-green-200 bg-green-50 px-4 py-3 text-[11px] text-green-700">
        <Check className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
        {message}
      </p>
    );
  }

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-4">
      {status === "error" && (
        <p
          role="alert"
          className="flex items-start gap-2 border border-[--color-danger]/30 bg-[--color-danger]/8 px-3 py-2.5 text-[11px] text-[--color-danger]"
        >
          <AlertCircle className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
          {message}
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Name" htmlFor="c-name" required>
          <Input id="c-name" name="name" required maxLength={80} />
        </Field>
        <Field label="Email" htmlFor="c-email" required>
          <Input id="c-email" name="email" type="email" required />
        </Field>
      </div>

      <Field label="Subject" htmlFor="c-subject" required>
        <Input id="c-subject" name="subject" required maxLength={120} />
      </Field>

      <Field label="Message" htmlFor="c-message" required>
        <Textarea
          id="c-message"
          name="message"
          required
          minLength={10}
          maxLength={2000}
          className="min-h-32"
        />
      </Field>

      <Button type="submit" loading={status === "sending"} className="self-start">
        Send Message
      </Button>
    </form>
  );
}
