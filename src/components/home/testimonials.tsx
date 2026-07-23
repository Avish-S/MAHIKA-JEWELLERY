import { Container, Rating, SectionHeading } from "@/components/ui/primitives";
import type { Testimonial } from "@/types";
import { Quote } from "lucide-react";

export function Testimonials({
  title,
  eyebrow,
  items,
}: {
  title: string;
  eyebrow?: string;
  items: Testimonial[];
}) {
  if (!items.length) return null;

  return (
    <section aria-label="Customer testimonials" className="bg-beige-100 py-16">
      <Container>
        <SectionHeading eyebrow={eyebrow} title={title} />

        <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="relative flex flex-col gap-4 border border-line bg-beige-50 p-6 transition-all duration-500 hover:-translate-y-1 hover:border-gold-500/40 hover:shadow-card"
            >
              <Quote
                className="h-6 w-6 text-gold-500/35"
                strokeWidth={1}
                aria-hidden
              />
              <blockquote className="flex-1 text-sm leading-relaxed text-ink-soft">
                “{item.quote}”
              </blockquote>
              <footer className="flex items-center justify-between gap-3 border-t border-line pt-4">
                <div>
                  <p className="text-xs font-medium text-green-900">{item.name}</p>
                  {item.location && (
                    <p className="text-[10px] uppercase tracking-luxe text-muted">
                      {item.location}
                    </p>
                  )}
                </div>
                <Rating value={item.rating} />
              </footer>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
