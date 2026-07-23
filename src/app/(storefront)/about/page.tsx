import { PageHeader } from "@/components/layout/page-header";
import { Container, SectionHeading } from "@/components/ui/primitives";
import { Icon } from "@/components/ui/icon";
import { getSettings } from "@/services/cms";
import type { Metadata } from "next";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSettings();
  return {
    title: "About Us",
    description: settings.brand.footerBlurb,
  };
}

export default async function AboutPage() {
  const settings = await getSettings();

  const values = [
    {
      icon: "gem",
      title: "Craftsmanship",
      body: "Every piece is finished by hand. Stones are set one at a time, and nothing leaves the workshop until it sits right.",
    },
    {
      icon: "badge-check",
      title: "Certified & Hallmarked",
      body: "Authenticity is not a promise, it is a certificate. Every piece is hallmarked and documented.",
    },
    {
      icon: "heart",
      title: "Made to be worn",
      body: "Heirloom jewellery that stays in a locker is a waste. We design for weight, comfort and everyday wear.",
    },
  ];

  return (
    <>
      <PageHeader
        title="About Mahika"
        subtitle={settings.brand.tagline}
        crumbs={[{ href: "/about", label: "About Us" }]}
      />

      <Container className="py-14">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm leading-relaxed text-ink-soft">
            {settings.brand.footerBlurb}
          </p>
          <p className="mt-4 text-sm leading-relaxed text-ink-soft">
            We started Mahika because the jewellery we wanted did not exist at a price
            we could justify — either mass-produced and lifeless, or beautiful and
            absurd. So we went to the artisans directly, kept the range tight, and
            sell it ourselves. What you pay for is the making, not the markup.
          </p>
        </div>

        <div className="mt-14">
          <SectionHeading eyebrow="What we stand for" title="Our Promise" />

          <ul className="mt-10 grid grid-cols-1 gap-5 md:grid-cols-3">
            {values.map((value) => (
              <li
                key={value.title}
                className="flex flex-col items-center gap-3 border border-line bg-beige-50 p-7 text-center"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full border border-gold-500/40">
                  <Icon name={value.icon} className="h-4 w-4 text-gold-600" />
                </span>
                <h3 className="text-lg text-green-900">{value.title}</h3>
                <p className="text-xs leading-relaxed text-muted">{value.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </>
  );
}
