import { Container } from "@/components/ui/primitives";
import { ChevronRight } from "lucide-react";
import Link from "next/link";

/** Shared page banner for catalogue, category, collection and static pages. */
export function PageHeader({
  title,
  subtitle,
  crumbs = [],
}: {
  title: string;
  subtitle?: string;
  crumbs?: { href: string; label: string }[];
}) {
  return (
    <div className="border-b border-line bg-beige-100 py-10">
      <Container className="flex flex-col items-center gap-2 text-center">
        <h1 className="text-3xl text-green-900 sm:text-4xl">{title}</h1>
        <span className="h-px w-16 rule-gold" aria-hidden />
        {subtitle && (
          <p className="max-w-xl text-sm leading-relaxed text-muted">{subtitle}</p>
        )}

        {crumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="mt-1">
            <ol className="flex flex-wrap items-center justify-center gap-1 text-[10px] uppercase tracking-luxe text-muted">
              <li className="flex items-center gap-1">
                <Link href="/" className="transition-colors hover:text-green-700">
                  Home
                </Link>
                <ChevronRight className="h-3 w-3 opacity-50" aria-hidden />
              </li>
              {crumbs.map((crumb, i) => {
                const last = i === crumbs.length - 1;
                return (
                  <li key={crumb.href} className="flex items-center gap-1">
                    {last ? (
                      <span aria-current="page" className="text-green-800">
                        {crumb.label}
                      </span>
                    ) : (
                      <>
                        <Link
                          href={crumb.href}
                          className="transition-colors hover:text-green-700"
                        >
                          {crumb.label}
                        </Link>
                        <ChevronRight className="h-3 w-3 opacity-50" aria-hidden />
                      </>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
        )}
      </Container>
    </div>
  );
}
