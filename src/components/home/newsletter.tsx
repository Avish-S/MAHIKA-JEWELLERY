"use client";

import { Container } from "@/components/ui/primitives";
import { Check, Loader2 } from "lucide-react";
import * as React from "react";

export function Newsletter({
  title,
  body,
  ctaLabel,
  placeholder,
}: {
  title: string;
  body?: string;
  ctaLabel: string;
  placeholder: string;
}) {
  const [email, setEmail] = React.useState("");
  const [status, setStatus] = React.useState<
    "idle" | "loading" | "done" | "error"
  >("idle");
  const [message, setMessage] = React.useState("");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setStatus("loading");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { message?: string };

      if (!res.ok) throw new Error(data.message ?? "Something went wrong.");

      setStatus("done");
      setMessage(data.message ?? "You're on the list.");
      setEmail("");
    } catch (error) {
      setStatus("error");
      setMessage((error as Error).message);
    }
  }

  return (
    <section className="relative isolate overflow-hidden bg-green-800 py-16">
      {/* Subtle gold vignette so the block doesn't read as a flat rectangle. */}
      <div
        className="absolute inset-0 -z-10 opacity-[0.07]"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 30%, var(--color-gold-500), transparent 55%), radial-gradient(circle at 80% 70%, var(--color-gold-500), transparent 55%)",
        }}
        aria-hidden
      />

      <Container className="flex flex-col items-center text-center">
        <h2 className="text-3xl text-beige-100 sm:text-4xl">{title}</h2>
        <span className="my-4 h-px w-16 rule-gold opacity-70" aria-hidden />
        {body && (
          <p className="max-w-md text-sm leading-relaxed text-beige-300/75">
            {body}
          </p>
        )}

        <form
          onSubmit={onSubmit}
          className="mt-7 flex w-full max-w-md flex-col gap-2 sm:flex-row"
        >
          <label htmlFor="newsletter-email" className="sr-only">
            Email address
          </label>
          <input
            id="newsletter-email"
            type="email"
            required
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (status !== "idle") setStatus("idle");
            }}
            placeholder={placeholder}
            disabled={status === "loading"}
            className="flex-1 rounded-[2px] border border-beige-300/25 bg-green-900/60 px-4 py-3 text-xs text-beige-100 placeholder:text-beige-300/45 outline-none transition-colors focus:border-gold-500 disabled:opacity-60"
          />
          <button
            type="submit"
            disabled={status === "loading" || status === "done"}
            className="flex cursor-pointer items-center justify-center gap-2 rounded-[2px] bg-gold-500 px-7 py-3 text-[10px] font-semibold uppercase tracking-luxe text-green-950 transition-all duration-300 hover:bg-gold-400 disabled:opacity-60"
          >
            {status === "loading" && (
              <Loader2 className="h-3 w-3 animate-spin" aria-hidden />
            )}
            {status === "done" && <Check className="h-3 w-3" aria-hidden />}
            {status === "done" ? "Subscribed" : ctaLabel}
          </button>
        </form>

        {message && (
          <p
            role="status"
            className={`mt-3 text-[11px] ${
              status === "error" ? "text-red-300" : "text-gold-300"
            }`}
          >
            {message}
          </p>
        )}
      </Container>
    </section>
  );
}
