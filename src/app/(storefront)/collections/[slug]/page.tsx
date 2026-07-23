import { Catalogue } from "@/components/catalogue/catalogue";
import { PageHeader } from "@/components/layout/page-header";
import { getCollectionBySlug, getCollections } from "@/services/catalog";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export async function generateStaticParams() {
  // Best effort — see the note in category/[slug]. Never fail the build on an
  // unreachable database.
  try {
    const collections = await getCollections();
    return collections.map((c) => ({ slug: c.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/collections/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollectionBySlug(slug);
  if (!collection) return { title: "Collection not found" };

  return {
    title: collection.seo?.title ?? collection.name,
    description: collection.seo?.description ?? collection.description,
  };
}

export default async function CollectionPage({
  params,
  searchParams,
}: PageProps<"/collections/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;

  const collection = await getCollectionBySlug(slug);
  if (!collection || !collection.visible) notFound();

  return (
    <>
      <PageHeader
        title={collection.name}
        subtitle={collection.description}
        crumbs={[
          { href: "/collections", label: "Collections" },
          { href: `/collections/${collection.slug}`, label: collection.name },
        ]}
      />
      <Catalogue
        searchParams={query}
        overrides={{ collectionSlug: collection.slug }}
        perPage={12}
      />
    </>
  );
}
