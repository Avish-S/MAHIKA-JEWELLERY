import { ProductCard } from "@/components/product/product-card";
import { Button } from "@/components/ui/button";
import { Container, EmptyState } from "@/components/ui/primitives";
import { getFilterGroups, queryProducts } from "@/services/catalog";
import {
  parseProductQuery,
  parseView,
  type SearchParams,
} from "@/lib/product-query";
import { cn } from "@/lib/utils";
import type { ProductQuery } from "@/types";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { FilterSidebar } from "./filter-sidebar";
import { Pagination } from "./pagination";
import { Toolbar } from "./toolbar";

/**
 * The shared catalogue browser: filter sidebar + toolbar + grid + pagination.
 * Used by the homepage section, /catalogue, and every category and collection
 * page, so all of them behave identically.
 */
export async function Catalogue({
  searchParams,
  overrides = {},
  perPage = 12,
  showFilters = true,
  className,
}: {
  searchParams: SearchParams;
  overrides?: Partial<ProductQuery>;
  perPage?: number;
  showFilters?: boolean;
  className?: string;
}) {
  const query = parseProductQuery(searchParams, { perPage, ...overrides });
  const view = parseView(searchParams);

  const results = await queryProducts(query);

  // Counts are computed against the same scope the shopper is browsing (minus
  // the facets themselves), so an option never advertises results it can't show.
  const scope = await queryProducts({
    ...query,
    attributes: {},
    minPrice: undefined,
    maxPrice: undefined,
    page: 1,
    perPage: 10_000,
  });

  const groups = showFilters
    ? await getFilterGroups({ scope: scope.items })
    : [];

  return (
    <Container className={cn("py-8", className)}>
      <div
        className={cn(
          "gap-5 border border-line bg-beige-50 p-4 shadow-card sm:p-5",
          showFilters ? "lg:grid lg:grid-cols-[220px_1fr]" : "block",
        )}
      >
        {showFilters && (
          <div className="mb-4 lg:mb-0">
            <FilterSidebar groups={groups} className="lg:sticky lg:top-40" />
          </div>
        )}

        <div className="flex flex-col">
          <Toolbar
            total={results.total}
            page={results.page}
            perPage={results.perPage}
            view={view}
          />

          {results.items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="Nothing matches those filters"
              description="Try widening your price range or clearing a filter or two."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link href="/catalogue">Clear all filters</Link>
                </Button>
              }
            />
          ) : (
            <ul
              className={cn(
                "mt-5 grid gap-4",
                view === "grid"
                  ? "grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
                  : "grid-cols-1",
              )}
            >
              {results.items.map((product, i) => (
                <li key={product.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 8) * 40}ms` }}>
                  <ProductCard
                    product={product}
                    view={view}
                    priority={i < 4}
                  />
                </li>
              ))}
            </ul>
          )}

          <Pagination page={results.page} totalPages={results.totalPages} />
        </div>
      </div>
    </Container>
  );
}
