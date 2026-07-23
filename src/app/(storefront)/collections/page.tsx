import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/primitives";
import { getCollections } from "@/services/catalog";
import { queryProducts } from "@/services/catalog";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Our Collections",
  description: "Explore the Mahika Jewellery collections.",
};

export default async function CollectionsPage() {
  const collections = await getCollections();

  // Show a real count per collection rather than a decorative number.
  const withCounts = await Promise.all(
    collections.map(async (collection) => {
      const { total } = await queryProducts({
        collectionSlug: collection.slug,
        perPage: 1,
      });
      return { collection, total };
    }),
  );

  return (
    <>
      <PageHeader
        title="Our Collections"
        subtitle="Curated edits, each built around a single idea."
        crumbs={[{ href: "/collections", label: "Collections" }]}
      />

      <Container className="py-12">
        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {withCounts.map(({ collection, total }) => (
            <li key={collection.id}>
              <Link
                href={`/collections/${collection.slug}`}
                className="group relative flex aspect-4/3 items-end overflow-hidden border border-line"
              >
                {collection.image && (
                  <Image
                    src={collection.image}
                    alt=""
                    fill
                    sizes="(max-width: 640px) 100vw, 33vw"
                    className="object-cover transition-transform duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-105"
                  />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-green-950/85 via-green-950/25 to-transparent" />

                <div className="relative z-10 w-full p-6">
                  <h2 className="font-display text-2xl uppercase tracking-luxe text-beige-100">
                    {collection.name}
                  </h2>
                  {collection.description && (
                    <p className="mt-1 text-[11px] leading-relaxed text-beige-300/80">
                      {collection.description}
                    </p>
                  )}
                  <p className="mt-2 text-[10px] uppercase tracking-luxe text-gold-400">
                    {total} piece{total === 1 ? "" : "s"}
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
