import { Catalogue } from "@/components/catalogue/catalogue";
import { PageHeader } from "@/components/layout/page-header";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Catalogue",
  description:
    "Browse the complete Mahika Jewellery catalogue — necklaces, earrings, mangalsutra, bangles, rings and more.",
};

export default async function CataloguePage({
  searchParams,
}: PageProps<"/catalogue">) {
  const params = await searchParams;

  const q = typeof params.q === "string" ? params.q : undefined;
  const isNew = params.new === "1";
  const isBest = params.best === "1";

  const title = q
    ? `Search results for “${q}”`
    : isNew
      ? "New Arrivals"
      : isBest
        ? "Best Sellers"
        : "Catalogue";

  const subtitle = q
    ? undefined
    : isNew
      ? "The latest additions to the Mahika collection."
      : isBest
        ? "The pieces our customers reach for most."
        : "Every piece we make, in one place.";

  return (
    <>
      <PageHeader
        title={title}
        subtitle={subtitle}
        crumbs={[{ href: "/catalogue", label: title }]}
      />
      <Catalogue searchParams={params} perPage={12} />
    </>
  );
}
