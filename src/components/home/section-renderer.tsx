import { Catalogue } from "@/components/catalogue/catalogue";
import { Container, SectionHeading } from "@/components/ui/primitives";
import type { SearchParams } from "@/lib/product-query";
import { getCategories } from "@/services/catalog";
import type {
  HeroSlide,
  HomepageSection,
  PromoTile,
  Testimonial,
  TrustBadge,
} from "@/types";
import { CategoryRail } from "./category-rail";
import { Hero } from "./hero";
import { Newsletter } from "./newsletter";
import { PromoTiles } from "./promo-tiles";
import { FeatureStrip, TrustBadges } from "./strips";
import { Testimonials } from "./testimonials";

/**
 * Renders one CMS section. The homepage is nothing but an ordered list of these
 * (Spec Doc 1A §6: sections can be reordered, hidden, renamed or deleted from
 * admin) — so adding a section type here is the only code a new block needs.
 *
 * `config` is stored as free-form JSON, so each branch reads it defensively:
 * a half-filled section from the admin builder should degrade, not crash.
 */
export async function SectionRenderer({
  section,
  searchParams,
}: {
  section: HomepageSection;
  searchParams: SearchParams;
}) {
  const config = section.config ?? {};

  switch (section.type) {
    case "hero": {
      const slides = (config.slides as HeroSlide[]) ?? [];
      return (
        <Hero slides={slides} autoplayMs={(config.autoplayMs as number) ?? 6000} />
      );
    }

    case "trust_badges":
      return <TrustBadges badges={(config.badges as TrustBadge[]) ?? []} />;

    case "feature_strip":
      return <FeatureStrip features={(config.features as TrustBadge[]) ?? []} />;

    case "category_rail": {
      const all = await getCategories();
      const ids = (config.categoryIds as string[]) ?? [];
      const categories =
        config.showAll !== false || ids.length === 0
          ? all
          : all.filter((c) => ids.includes(c.id));
      return <CategoryRail categories={categories} />;
    }

    case "product_grid": {
      const source = (config.source as string) ?? "all";
      const overrides =
        source === "featured"
          ? { featured: true }
          : source === "new"
            ? { isNew: true }
            : source === "best_sellers"
              ? { isBestSeller: true }
              : {};

      return (
        <section className="bg-beige-200">
          {Boolean(config.title) && (
            <Container className="pt-12">
              <SectionHeading
                eyebrow={config.eyebrow as string | undefined}
                title={config.title as string}
                subtitle={config.subtitle as string | undefined}
              />
            </Container>
          )}
          <Catalogue
            searchParams={searchParams}
            overrides={overrides}
            perPage={(config.perPage as number) ?? 12}
            showFilters={config.showFilters !== false}
          />
        </section>
      );
    }

    case "promo_tiles":
      return <PromoTiles tiles={(config.tiles as PromoTile[]) ?? []} />;

    case "testimonials":
      return (
        <Testimonials
          title={(config.title as string) ?? "What Our Customers Say"}
          eyebrow={config.eyebrow as string | undefined}
          items={(config.items as Testimonial[]) ?? []}
        />
      );

    case "newsletter":
      return (
        <Newsletter
          title={(config.title as string) ?? "Join Our List"}
          body={config.body as string | undefined}
          ctaLabel={(config.ctaLabel as string) ?? "Subscribe"}
          placeholder={(config.placeholder as string) ?? "Enter your email"}
        />
      );

    case "rich_text":
      return (
        <section className="bg-beige-100 py-16">
          <Container className="flex flex-col items-center text-center">
            {Boolean(config.title) && (
              <SectionHeading title={config.title as string} />
            )}
            {Boolean(config.body) && (
              <p className="mt-5 max-w-2xl text-sm leading-relaxed text-ink-soft">
                {config.body as string}
              </p>
            )}
          </Container>
        </section>
      );

    default:
      // An unknown type means the CMS is ahead of the deployed code. Render
      // nothing rather than throwing and taking the whole page down.
      return null;
  }
}
