import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/primitives";
import { formatINR } from "@/lib/utils";
import { getSettings } from "@/services/cms";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQs",
  description: "Answers to common questions about ordering from Mahika Jewellery.",
};

export default async function FaqPage() {
  const s = await getSettings();

  const faqs = [
    {
      q: "How long will my order take to arrive?",
      a: `Orders typically arrive in ${s.shipping.estimatedDaysMin}–${s.shipping.estimatedDaysMax} working days. You'll get tracking as soon as it ships, and your order page updates at every step.`,
    },
    {
      q: "Do you offer free shipping?",
      a:
        s.shipping.freeShippingThreshold > 0
          ? `Yes — shipping is free on orders above ${formatINR(s.shipping.freeShippingThreshold)}. Below that a flat ${formatINR(s.shipping.flatRate)} applies.`
          : `A flat shipping charge of ${formatINR(s.shipping.flatRate)} applies to all orders.`,
    },
    {
      q: "Can I return a piece?",
      a: s.returns.policy,
    },
    {
      q: "Is the jewellery hallmarked?",
      a: "Yes. Every piece is certified and hallmarked, and the certificate ships with your order.",
    },
    {
      q: "Are prices inclusive of GST?",
      a: `${s.tax.pricesIncludeGst ? "Yes — all prices include" : "No — GST is added at checkout at"} GST at ${s.tax.defaultGstRate}%. You'll see the exact breakdown on every product page.`,
    },
    {
      q: "How should I care for my jewellery?",
      a: "Keep it away from perfume, water and direct sunlight, and store each piece in its own pouch. Wipe with a soft dry cloth after wearing.",
    },
    {
      q: "Do you take bulk or wedding orders?",
      a: `We do, and we offer special pricing for them. Email ${s.contact.email} or call ${s.contact.phone} and we'll help you plan it.`,
    },
    {
      q: "Do you ship internationally?",
      a: "Yes, we ship worldwide. Duties and taxes on international orders are payable by the recipient.",
    },
  ];

  // FAQ structured data — these are exactly the questions a search engine shows.
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <PageHeader
        title="Frequently Asked Questions"
        crumbs={[{ href: "/faq", label: "FAQs" }]}
      />

      <Container className="py-12">
        <ul className="mx-auto flex max-w-2xl flex-col gap-3">
          {faqs.map((faq) => (
            <li key={faq.q} className="border border-line bg-beige-50">
              <details className="group">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-4 text-sm text-green-900 transition-colors hover:text-green-600">
                  {faq.q}
                  <span
                    className="shrink-0 text-lg leading-none text-gold-600 transition-transform duration-300 group-open:rotate-45"
                    aria-hidden
                  >
                    +
                  </span>
                </summary>
                <p className="border-t border-line px-4 py-3 text-xs leading-relaxed text-ink-soft">
                  {faq.a}
                </p>
              </details>
            </li>
          ))}
        </ul>
      </Container>
    </>
  );
}
