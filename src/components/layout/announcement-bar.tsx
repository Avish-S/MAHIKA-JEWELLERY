"use client";

/**
 * Editable announcement ticker (Spec Doc 1A §6). Messages are duplicated once
 * so the marquee can loop seamlessly at -50%.
 */
export function AnnouncementBar({ messages }: { messages: string[] }) {
  if (!messages.length) return null;

  const track = [...messages, ...messages];

  return (
    <div className="overflow-hidden border-b border-gold-500/20 bg-beige-300/80 py-1.5">
      <div
        className="flex w-max animate-marquee items-center gap-12 hover:[animation-play-state:paused]"
        // The ticker is decorative repetition of copy already available in the
        // page; announcing it on loop would be hostile to screen readers.
        aria-hidden
      >
        {track.map((message, i) => (
          <span
            key={i}
            className="flex shrink-0 items-center gap-12 text-[10px] uppercase tracking-luxe text-green-900/80"
          >
            {message}
            <span className="h-1 w-1 rotate-45 bg-gold-500" />
          </span>
        ))}
      </div>
      <p className="sr-only">{messages.join(". ")}</p>
    </div>
  );
}
