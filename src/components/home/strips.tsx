import { Icon } from "@/components/ui/icon";
import { Container } from "@/components/ui/primitives";
import type { TrustBadge } from "@/types";

/**
 * Trust badges — the dark strip that sits directly under the hero.
 * (Spec Doc 1A §6 "trust badges".)
 */
export function TrustBadges({ badges }: { badges: TrustBadge[] }) {
  if (!badges.length) return null;

  return (
    <section aria-label="Why shop with us" className="bg-green-800">
      <Container>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 py-7 lg:grid-cols-4">
          {badges.map((badge) => (
            <li key={badge.id} className="flex items-center justify-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gold-500/40">
                <Icon name={badge.icon} className="h-4 w-4 text-gold-400" />
              </span>
              <span className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-luxe text-beige-100">
                  {badge.title}
                </span>
                <span className="block text-[10px] text-beige-300/65">
                  {badge.subtitle}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}

/**
 * Feature strip — the light band below the catalogue (returns, shipping,
 * discounts, support).
 */
export function FeatureStrip({ features }: { features: TrustBadge[] }) {
  if (!features.length) return null;

  return (
    <section aria-label="Store policies" className="border-y border-line bg-beige-200">
      <Container>
        <ul className="grid grid-cols-1 gap-x-4 gap-y-6 py-8 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((feature, i) => (
            <li
              key={feature.id}
              className={`flex items-center justify-center gap-3 ${
                i > 0 ? "lg:border-l lg:border-line" : ""
              }`}
            >
              <Icon name={feature.icon} className="h-6 w-6 shrink-0 text-green-700" />
              <span className="min-w-0">
                <span className="block text-[10px] font-semibold uppercase tracking-luxe text-green-900">
                  {feature.title}
                </span>
                <span className="block text-[10px] text-muted">
                  {feature.subtitle}
                </span>
              </span>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
