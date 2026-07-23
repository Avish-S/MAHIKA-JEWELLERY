import { Container } from "@/components/ui/primitives";
import type { Category } from "@/types";
import Image from "next/image";
import Link from "next/link";

/**
 * "Shop by category" rail. Horizontally scrollable on small screens rather than
 * wrapping — keeps the row silhouette the design depends on (Spec Doc 2A).
 */
export function CategoryRail({ categories }: { categories: Category[] }) {
  if (!categories.length) return null;

  return (
    <section aria-label="Shop by category" className="bg-beige-200 py-8">
      <Container>
        <ul className="no-scrollbar flex snap-x snap-mandatory gap-1 overflow-x-auto lg:justify-center lg:overflow-visible">
          {categories.map((category, i) => (
            <li
              key={category.id}
              className={`flex shrink-0 snap-start justify-center lg:flex-1 ${
                i > 0 ? "lg:border-l lg:border-line" : ""
              }`}
            >
              <Link
                href={`/category/${category.slug}`}
                className="group flex w-24 flex-col items-center gap-2.5 px-2 py-1 sm:w-28"
              >
                <span className="relative h-16 w-16 overflow-hidden rounded-full border border-transparent transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-1 group-hover:border-gold-500/50 group-hover:shadow-card">
                  {category.icon && (
                    <Image
                      src={category.icon}
                      alt=""
                      fill
                      sizes="64px"
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  )}
                </span>
                <span className="text-center text-[9px] font-medium uppercase tracking-luxe text-green-900 transition-colors group-hover:text-gold-600">
                  {category.name}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </section>
  );
}
