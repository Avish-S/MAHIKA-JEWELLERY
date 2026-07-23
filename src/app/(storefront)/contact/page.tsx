import { PageHeader } from "@/components/layout/page-header";
import { ContactForm } from "@/components/contact-form";
import { Container } from "@/components/ui/primitives";
import { getSettings } from "@/services/cms";
import { Mail, MapPin, Phone } from "lucide-react";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact Us",
  description: "Get in touch with Mahika Jewellery.",
};

export default async function ContactPage() {
  const settings = await getSettings();
  const { contact } = settings;

  return (
    <>
      <PageHeader
        title="Contact Us"
        subtitle="Questions about a piece, a bulk order, or an existing order? We're here."
        crumbs={[{ href: "/contact", label: "Contact Us" }]}
      />

      <Container className="py-12">
        <div className="mx-auto grid max-w-4xl grid-cols-1 gap-8 lg:grid-cols-[1fr_1.3fr]">
          <div className="flex flex-col gap-4">
            <h2 className="text-xl text-green-900">Reach us directly</h2>
            <ul className="flex flex-col gap-4">
              <li className="flex items-start gap-3">
                <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-700" aria-hidden />
                <span>
                  <span className="block text-[10px] uppercase tracking-luxe text-muted">
                    Email
                  </span>
                  <a
                    href={`mailto:${contact.email}`}
                    className="text-xs text-green-900 transition-colors hover:text-green-600"
                  >
                    {contact.email}
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <Phone className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-700" aria-hidden />
                <span>
                  <span className="block text-[10px] uppercase tracking-luxe text-muted">
                    Phone
                  </span>
                  <a
                    href={`tel:${contact.phone.replace(/\s/g, "")}`}
                    className="text-xs text-green-900 transition-colors hover:text-green-600"
                  >
                    {contact.phone}
                  </a>
                </span>
              </li>
              <li className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-green-700" aria-hidden />
                <span>
                  <span className="block text-[10px] uppercase tracking-luxe text-muted">
                    Address
                  </span>
                  <span className="text-xs text-green-900">{contact.address}</span>
                </span>
              </li>
            </ul>

            {contact.whatsapp && (
              <a
                href={`https://wa.me/${contact.whatsapp}`}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-2 inline-flex w-fit items-center rounded-[2px] border border-green-800 px-5 py-2.5 text-[10px] font-semibold uppercase tracking-luxe text-green-800 transition-colors hover:bg-green-800 hover:text-beige-100"
              >
                Chat on WhatsApp
              </a>
            )}
          </div>

          <div className="border border-line bg-beige-50 p-6">
            <h2 className="mb-4 text-xl text-green-900">Send a message</h2>
            <ContactForm />
          </div>
        </div>
      </Container>
    </>
  );
}
