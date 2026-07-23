"use client";

import { useStore } from "@/components/providers/store";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Container, EmptyState, Rating, Skeleton } from "@/components/ui/primitives";
import { useProducts } from "@/hooks/use-products";
import { formatINR } from "@/lib/utils";
import { Repeat2, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

export default function ComparePage() {
  const { compare, ready, toggleCompare, clearCompare, addToCart } = useStore();
  const { products, loading } = useProducts(compare, ready);

  // Build the attribute rows from whatever the compared products actually have,
  // so a new admin-created filter group shows up here with no code change.
  const attributeKeys = [
    ...new Set(products.flatMap((p) => Object.keys(p.attributes))),
  ];

  return (
    <>
      <PageHeader
        title="Compare"
        subtitle="Put pieces side by side before you decide."
        crumbs={[{ href: "/compare", label: "Compare" }]}
      />

      <Container className="py-10">
        {!ready || loading ? (
          <Skeleton className="h-96 w-full" />
        ) : products.length === 0 ? (
          <EmptyState
            icon={Repeat2}
            title="Nothing to compare yet"
            description="Add up to four pieces using the compare button on any product."
            action={
              <Button asChild>
                <Link href="/catalogue">Browse the catalogue</Link>
              </Button>
            }
          />
        ) : (
          <>
            <div className="mb-4 flex justify-end">
              <Button variant="ghost" size="sm" onClick={clearCompare}>
                Clear all
              </Button>
            </div>

            <div className="overflow-x-auto border border-line bg-beige-50">
              <table className="w-full min-w-[640px] border-collapse text-xs">
                <caption className="sr-only">Product comparison</caption>
                <thead>
                  <tr>
                    <th scope="row" className="w-32 border-b border-line p-3 text-left align-bottom">
                      <span className="text-[10px] uppercase tracking-luxe text-muted">
                        Product
                      </span>
                    </th>
                    {products.map((product) => (
                      <th
                        key={product.id}
                        scope="col"
                        className="relative border-b border-l border-line p-3 text-left align-top"
                      >
                        <button
                          type="button"
                          onClick={() => toggleCompare(product.id)}
                          aria-label={`Remove ${product.title} from compare`}
                          className="absolute right-2 top-2 cursor-pointer p-1 text-muted transition-colors hover:text-[--color-danger]"
                        >
                          <X className="h-3 w-3" aria-hidden />
                        </button>

                        <Link href={`/product/${product.slug}`} className="group block">
                          <span className="relative mb-2 block aspect-square w-full overflow-hidden bg-beige-300">
                            {product.images[0] && (
                              <Image
                                src={product.images[0].url}
                                alt=""
                                fill
                                sizes="200px"
                                className="object-cover transition-transform duration-500 group-hover:scale-105"
                              />
                            )}
                          </span>
                          <span className="block pr-4 font-sans text-xs font-normal text-green-900 transition-colors group-hover:text-green-600">
                            {product.title}
                          </span>
                        </Link>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody>
                  <Row label="Price">
                    {products.map((p) => (
                      <Cell key={p.id}>
                        <span className="text-sm font-medium text-green-800">
                          {formatINR(p.price)}
                        </span>
                        {p.mrp > p.price && (
                          <span className="ml-1.5 text-[10px] text-muted line-through">
                            {formatINR(p.mrp)}
                          </span>
                        )}
                      </Cell>
                    ))}
                  </Row>

                  <Row label="Rating">
                    {products.map((p) => (
                      <Cell key={p.id}>
                        <Rating value={p.ratingAvg} count={p.ratingCount} />
                      </Cell>
                    ))}
                  </Row>

                  <Row label="Availability">
                    {products.map((p) => (
                      <Cell key={p.id}>
                        <span
                          className={
                            p.stock > 0 ? "text-green-600" : "text-[--color-danger]"
                          }
                        >
                          {p.stock > 0 ? `In stock (${p.stock})` : "Out of stock"}
                        </span>
                      </Cell>
                    ))}
                  </Row>

                  <Row label="Weight">
                    {products.map((p) => (
                      <Cell key={p.id}>
                        {p.weightGrams ? `${p.weightGrams} g` : "—"}
                      </Cell>
                    ))}
                  </Row>

                  <Row label="SKU">
                    {products.map((p) => (
                      <Cell key={p.id}>{p.sku}</Cell>
                    ))}
                  </Row>

                  {attributeKeys.map((key) => (
                    <Row key={key} label={key}>
                      {products.map((p) => (
                        <Cell key={p.id}>
                          <span className="capitalize">
                            {(p.attributes[key] ?? [])
                              .map((v) => v.replace(/-/g, " "))
                              .join(", ") || "—"}
                          </span>
                        </Cell>
                      ))}
                    </Row>
                  ))}

                  <Row label="">
                    {products.map((p) => (
                      <Cell key={p.id}>
                        <Button
                          size="sm"
                          disabled={p.stock <= 0}
                          onClick={() => addToCart(p.id, 1)}
                          className="w-full"
                        >
                          {p.stock > 0 ? "Add to Bag" : "Sold Out"}
                        </Button>
                      </Cell>
                    ))}
                  </Row>
                </tbody>
              </table>
            </div>
          </>
        )}
      </Container>
    </>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <tr className="border-b border-line last:border-0">
      <th
        scope="row"
        className="p-3 text-left align-middle text-[10px] font-medium uppercase tracking-luxe text-muted"
      >
        {label}
      </th>
      {children}
    </tr>
  );
}

function Cell({ children }: { children: React.ReactNode }) {
  return (
    <td className="border-l border-line p-3 align-middle text-green-900">
      {children}
    </td>
  );
}
