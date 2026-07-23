"use client";

import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/input";
import { Rating } from "@/components/ui/primitives";
import { cn, formatDate } from "@/lib/utils";
import type { Review } from "@/types";
import { BadgeCheck, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import * as React from "react";

export function Reviews({
  productId,
  reviews,
  ratingAvg,
  ratingCount,
}: {
  productId: string;
  reviews: Review[];
  ratingAvg: number;
  ratingCount: number;
}) {
  const router = useRouter();
  const [open, setOpen] = React.useState(false);
  const [rating, setRating] = React.useState(0);
  const [hovered, setHovered] = React.useState(0);
  const [status, setStatus] = React.useState<"idle" | "sending" | "done" | "error">(
    "idle",
  );
  const [error, setError] = React.useState("");

  // Distribution bars, computed from the reviews actually shown.
  const distribution = [5, 4, 3, 2, 1].map((star) => {
    const count = reviews.filter((r) => Math.round(r.rating) === star).length;
    return {
      star,
      count,
      percent: reviews.length ? (count / reviews.length) * 100 : 0,
    };
  });

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (rating === 0) {
      setError("Please choose a star rating.");
      return;
    }

    setStatus("sending");
    const form = new FormData(event.currentTarget);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          name: form.get("name"),
          title: form.get("title"),
          body: form.get("body"),
        }),
      });

      const data = (await res.json()) as { message?: string };
      if (!res.ok) throw new Error(data.message ?? "Could not submit review.");

      setStatus("done");
      setOpen(false);
      setRating(0);
      // The review needs admin approval before it appears, so refresh to pick
      // up any that were auto-approved rather than optimistically inserting.
      router.refresh();
    } catch (err) {
      setStatus("error");
      setError((err as Error).message);
    }
  }

  return (
    <section className="mt-14" id="reviews">
      <h2 className="text-2xl text-green-900">Customer Reviews</h2>
      <span className="my-3 flex h-px w-14 rule-gold" aria-hidden />

      <div className="mt-5 grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
        {/* Summary */}
        <div className="flex flex-col gap-4 border border-line bg-beige-50 p-5">
          <div className="flex flex-col items-center gap-1.5 text-center">
            <span className="font-display text-4xl text-green-900">
              {ratingAvg.toFixed(1)}
            </span>
            <Rating value={ratingAvg} size={14} />
            <span className="text-[11px] text-muted">
              Based on {ratingCount} rating{ratingCount === 1 ? "" : "s"}
            </span>
          </div>

          {reviews.length > 0 && (
            <ul className="flex flex-col gap-1.5 border-t border-line pt-4">
              {distribution.map((d) => (
                <li key={d.star} className="flex items-center gap-2">
                  <span className="w-3 text-[10px] text-muted">{d.star}</span>
                  <Star className="h-2.5 w-2.5 text-gold-500" fill="currentColor" aria-hidden />
                  <span className="h-1 flex-1 overflow-hidden rounded-full bg-beige-300">
                    <span
                      className="block h-full rounded-full bg-gold-500 transition-all duration-700"
                      style={{ width: `${d.percent}%` }}
                    />
                  </span>
                  <span className="w-4 text-right text-[10px] text-muted">
                    {d.count}
                  </span>
                </li>
              ))}
            </ul>
          )}

          <Button
            variant={open ? "ghost" : "outline"}
            size="sm"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? "Cancel" : "Write a Review"}
          </Button>
        </div>

        {/* List + form */}
        <div className="flex flex-col gap-4">
          {open && (
            <form
              onSubmit={submit}
              className="flex flex-col gap-4 border border-line bg-beige-50 p-5 animate-fade-up"
            >
              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-medium uppercase tracking-luxe text-green-900">
                  Your rating <span className="text-[--color-danger]">*</span>
                </span>
                <div
                  className="flex items-center gap-1"
                  onMouseLeave={() => setHovered(0)}
                >
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHovered(star)}
                      aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      aria-pressed={rating === star}
                      className="cursor-pointer p-0.5 transition-transform hover:scale-110"
                    >
                      <Star
                        className={cn(
                          "h-5 w-5 transition-colors",
                          (hovered || rating) >= star
                            ? "text-gold-500"
                            : "text-beige-500",
                        )}
                        fill={(hovered || rating) >= star ? "currentColor" : "none"}
                        strokeWidth={1.5}
                        aria-hidden
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Your name" htmlFor="rv-name" required>
                  <Input id="rv-name" name="name" required maxLength={60} />
                </Field>
                <Field label="Review title" htmlFor="rv-title">
                  <Input id="rv-title" name="title" maxLength={80} />
                </Field>
              </div>

              <Field label="Your review" htmlFor="rv-body" required>
                <Textarea id="rv-body" name="body" required minLength={10} maxLength={1000} />
              </Field>

              {error && (
                <p role="alert" className="text-[11px] text-[--color-danger]">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-3">
                <Button type="submit" loading={status === "sending"} size="sm">
                  Submit Review
                </Button>
                <p className="text-[10px] text-muted">
                  Reviews appear once approved by our team.
                </p>
              </div>
            </form>
          )}

          {status === "done" && (
            <p
              role="status"
              className="border border-green-200 bg-green-50 px-4 py-3 text-xs text-green-700"
            >
              Thank you — your review has been submitted for approval.
            </p>
          )}

          {reviews.length === 0 ? (
            <p className="border border-line bg-beige-50 px-4 py-10 text-center text-xs text-muted">
              No reviews yet. Be the first to review this piece.
            </p>
          ) : (
            <ul className="flex flex-col gap-3">
              {reviews.map((review) => (
                <li
                  key={review.id}
                  className="border border-line bg-beige-50 p-5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-medium text-green-900">
                        {review.name}
                      </span>
                      {review.verifiedPurchase && (
                        <span className="inline-flex items-center gap-1 text-[9px] uppercase tracking-luxe text-green-600">
                          <BadgeCheck className="h-3 w-3" aria-hidden />
                          Verified
                        </span>
                      )}
                    </div>
                    <span className="text-[10px] text-muted">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>

                  <Rating value={review.rating} className="mt-1.5" />

                  {review.title && (
                    <p className="mt-2 text-xs font-medium text-green-900">
                      {review.title}
                    </p>
                  )}
                  <p className="mt-1 text-xs leading-relaxed text-ink-soft">
                    {review.body}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}
