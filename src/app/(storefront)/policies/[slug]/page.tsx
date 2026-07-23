import { PageHeader } from "@/components/layout/page-header";
import { Container } from "@/components/ui/primitives";
import { formatINR } from "@/lib/utils";
import { getSettings } from "@/services/cms";
import type { Settings } from "@/types";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

/**
 * Policy pages. The copy is assembled from the owner's actual settings — the
 * shipping page quotes the real threshold, the returns page the real window —
 * so these can never drift from what checkout enforces.
 */

type Section = { heading: string; body: string[] };

function buildPolicy(slug: string, s: Settings): { title: string; sections: Section[] } | null {
  const free = formatINR(s.shipping.freeShippingThreshold);
  const flat = formatINR(s.shipping.flatRate);

  switch (slug) {
    case "shipping":
      return {
        title: "Shipping & Delivery",
        sections: [
          {
            heading: "Delivery timelines",
            body: [
              `Orders are dispatched from ${s.contact.address} and typically arrive in ${s.shipping.estimatedDaysMin}–${s.shipping.estimatedDaysMax} working days.`,
              "You'll receive tracking as soon as your parcel is handed to the courier, and the order page updates automatically at every step.",
            ],
          },
          {
            heading: "Shipping charges",
            body: [
              s.shipping.freeShippingThreshold > 0
                ? `Shipping is free on orders above ${free}. Below that, a flat ${flat} applies.`
                : `A flat shipping charge of ${flat} applies to every order.`,
              s.shipping.handlingFee > 0
                ? `A handling fee of ${formatINR(s.shipping.handlingFee)} is added per order.`
                : "There are no handling fees.",
            ],
          },
          {
            heading: "International",
            body: [
              "We ship worldwide. International duties and taxes are payable by the recipient and are not included at checkout.",
            ],
          },
        ],
      };

    case "returns":
      return {
        title: "Returns & Exchange",
        sections: [
          { heading: "Our policy", body: [s.returns.policy] },
          {
            heading: "How to return",
            body: [
              `Open the order from your account and choose "Request a return" within ${s.returns.windowDays} days of delivery.`,
              "Once approved, we arrange a reverse pickup. Refunds are issued to the original payment method after inspection.",
            ],
          },
        ],
      };

    case "terms":
      return {
        title: "Terms & Conditions",
        sections: [
          {
            heading: "Using this site",
            body: [
              `By placing an order with ${s.brand.name} you agree to these terms. Prices are in Indian Rupees and ${s.tax.pricesIncludeGst ? "include" : "exclude"} GST at ${s.tax.defaultGstRate}%.`,
              "We may correct pricing or availability errors, including after an order is placed. If we do, we will contact you and refund in full where relevant.",
            ],
          },
          {
            heading: "Product representation",
            body: [
              "Jewellery is photographed as accurately as possible. Handmade pieces vary slightly, and screen colour reproduction differs between devices — these variations are not defects.",
            ],
          },
          {
            heading: "Contact",
            body: [
              `Questions about these terms: ${s.contact.email}${s.tax.gstin ? ` · GSTIN ${s.tax.gstin}` : ""}.`,
            ],
          },
        ],
      };

    case "privacy":
      return {
        title: "Privacy Policy",
        sections: [
          {
            heading: "What we collect",
            body: [
              "We collect only what an order needs: your name, contact details and shipping address, plus your order history.",
              "Card details are never seen or stored by us — payments are handled entirely by our payment provider.",
            ],
          },
          {
            heading: "How we use it",
            body: [
              "To fulfil your order, arrange delivery, handle returns, and — only if you opt in — to send occasional updates. We do not sell your data.",
            ],
          },
          {
            heading: "Your rights",
            body: [
              `Email ${s.contact.email} to access, correct or delete your data. We respond within 30 days.`,
            ],
          },
        ],
      };

    case "payments":
      return {
        title: "Payment Options",
        sections: [
          {
            heading: "How you can pay",
            body: [
              "We accept UPI, credit and debit cards, net banking and popular wallets through our secure payment gateway.",
              "Your payment is verified on our server before an order is confirmed — you are never charged for an order we cannot fulfil.",
            ],
          },
          {
            heading: "Taxes",
            body: [
              `All prices ${s.tax.pricesIncludeGst ? "include" : "exclude"} GST at ${s.tax.defaultGstRate}%. A tax breakdown appears on every product page and at checkout.`,
            ],
          },
        ],
      };

    default:
      return null;
  }
}

export async function generateStaticParams() {
  return ["shipping", "returns", "terms", "privacy", "payments"].map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({
  params,
}: PageProps<"/policies/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const settings = await getSettings();
  const policy = buildPolicy(slug, settings);

  return policy ? { title: policy.title } : { title: "Policy" };
}

export default async function PolicyPage({
  params,
}: PageProps<"/policies/[slug]">) {
  const { slug } = await params;
  const settings = await getSettings();
  const policy = buildPolicy(slug, settings);

  if (!policy) notFound();

  return (
    <>
      <PageHeader
        title={policy.title}
        crumbs={[{ href: `/policies/${slug}`, label: policy.title }]}
      />

      <Container className="py-12">
        <div className="mx-auto flex max-w-2xl flex-col gap-8">
          {policy.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-xl text-green-900">{section.heading}</h2>
              <span className="my-3 flex h-px w-12 rule-gold" aria-hidden />
              {section.body.map((paragraph, i) => (
                <p key={i} className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}

          <p className="border-t border-line pt-5 text-[10px] text-muted">
            Last updated {new Date(settings.updatedAt).toLocaleDateString("en-IN")}.
          </p>
        </div>
      </Container>
    </>
  );
}
