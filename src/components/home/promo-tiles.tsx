import type { PromoTile } from "@/types";
import Image from "next/image";
import Link from "next/link";

/**
 * Full-bleed promotional tiles. Each tile is admin-editable; the grid adapts to
 * however many the owner configures.
 */
export function PromoTiles({ tiles }: { tiles: PromoTile[] }) {
  if (!tiles.length) return null;

  return (
    <section aria-label="Featured" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
      {tiles.map((tile) => (
        <Link
          key={tile.id}
          href={tile.ctaHref}
          className="group relative isolate flex h-44 items-center overflow-hidden lg:h-48"
        >
          <Image
            src={tile.image}
            alt={tile.imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-beige-100/95 via-beige-100/70 to-transparent transition-colors duration-500 group-hover:from-beige-100/97" />

          <div className="relative z-10 max-w-[62%] px-6 sm:px-8">
            <h3 className="font-display text-xl uppercase tracking-luxe text-green-900 sm:text-2xl">
              {tile.title}
            </h3>
            {tile.subtitle && (
              <p className="mt-1.5 text-[11px] leading-relaxed text-ink-soft">
                {tile.subtitle}
              </p>
            )}
            <span className="mt-3 inline-block border-b border-green-800 pb-0.5 text-[10px] font-semibold uppercase tracking-luxe text-green-800 transition-colors group-hover:border-gold-600 group-hover:text-gold-600">
              {tile.ctaLabel}
            </span>
          </div>
        </Link>
      ))}
    </section>
  );
}
