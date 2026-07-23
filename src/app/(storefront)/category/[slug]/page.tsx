import { Catalogue } from "@/components/catalogue/catalogue";
import { PageHeader } from "@/components/layout/page-header";
import { getCategories, getCategoryBySlug } from "@/services/catalog";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

export async function generateStaticParams() {
  // Best effort: if the database isn't reachable at build time (e.g. Supabase
  // not provisioned yet), return no params rather than failing the build. The
  // pages still render fully on demand.
  try {
    const categories = await getCategories();
    return categories.map((c) => ({ slug: c.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: PageProps<"/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);
  if (!category) return { title: "Category not found" };

  return {
    title: category.seo?.title ?? category.name,
    description: category.seo?.description ?? category.description,
  };
}

export default async function CategoryPage({
  params,
  searchParams,
}: PageProps<"/category/[slug]">) {
  const { slug } = await params;
  const query = await searchParams;

  const category = await getCategoryBySlug(slug);
  if (!category || !category.visible) notFound();

  return (
    <>
      <PageHeader
        title={category.name}
        subtitle={category.description}
        crumbs={[
          { href: "/catalogue", label: "Catalogue" },
          { href: `/category/${category.slug}`, label: category.name },
        ]}
      />
      <Catalogue
        searchParams={query}
        overrides={{ categorySlug: category.slug }}
        perPage={12}
      />
    </>
  );
}
