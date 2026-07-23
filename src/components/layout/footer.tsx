import { Container } from "@/components/ui/primitives";
import {
  FacebookIcon,
  InstagramIcon,
  PinterestIcon,
  YoutubeIcon,
} from "@/components/ui/social-icons";
import { getSettings } from "@/services/cms";
import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { Logo } from "./logo";

/** Premium footer (Spec Doc 2A). Columns, links and contact are CMS-driven. */
export async function Footer() {
  const settings = await getSettings();
  const { brand, contact, footerColumns } = settings;

  const socials = [
    contact.instagram && {
      href: `https://instagram.com/${contact.instagram.replace("@", "")}`,
      icon: InstagramIcon,
      label: "Instagram",
    },
    contact.facebook && {
      href: `https://facebook.com/${contact.facebook}`,
      icon: FacebookIcon,
      label: "Facebook",
    },
    contact.pinterest && {
      href: `https://pinterest.com/${contact.pinterest}`,
      icon: PinterestIcon,
      label: "Pinterest",
    },
    contact.youtube && {
      href: `https://youtube.com/@${contact.youtube}`,
      icon: YoutubeIcon,
      label: "YouTube",
    },
  ].filter(Boolean) as {
    href: string;
    icon: typeof InstagramIcon;
    label: string;
  }[];

  return (
    <footer className="mt-auto bg-green-800 text-beige-200">
      <Container className="grid grid-cols-1 gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
        {/* Brand */}
        <div className="flex flex-col items-start gap-4">
          <Logo name={brand.name} logo={brand.logo} tone="light" size="sm" />
          <p className="max-w-xs text-xs leading-relaxed text-beige-300/70">
            {brand.footerBlurb}
          </p>
          {socials.length > 0 && (
            <ul className="flex items-center gap-2 pt-1">
              {socials.map(({ href, icon: Icon, label }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer noopener"
                    aria-label={label}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-beige-300/25 text-beige-300 transition-all duration-300 hover:border-gold-500 hover:text-gold-400"
                  >
                    <Icon className="h-3.5 w-3.5" />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Admin-managed link columns */}
        {[...footerColumns]
          .sort((a, b) => a.order - b.order)
          .map((column) => (
            <nav key={column.id} aria-label={column.heading}>
              <h3 className="mb-4 font-sans text-[10px] font-semibold uppercase tracking-luxe text-gold-400">
                {column.heading}
              </h3>
              <ul className="flex flex-col gap-2.5">
                {[...column.links]
                  .sort((a, b) => a.order - b.order)
                  .map((link) => (
                    <li key={link.id}>
                      <Link
                        href={link.href}
                        className="text-xs text-beige-300/75 transition-colors hover:text-gold-400"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </nav>
          ))}

        {/* Contact */}
        <div>
          <h3 className="mb-4 font-sans text-[10px] font-semibold uppercase tracking-luxe text-gold-400">
            Contact Us
          </h3>
          <ul className="flex flex-col gap-2.5 text-xs text-beige-300/75">
            <li>
              <a
                href={`mailto:${contact.email}`}
                className="flex items-start gap-2 transition-colors hover:text-gold-400"
              >
                <Mail className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
                {contact.email}
              </a>
            </li>
            <li>
              <a
                href={`tel:${contact.phone.replace(/\s/g, "")}`}
                className="flex items-start gap-2 transition-colors hover:text-gold-400"
              >
                <Phone className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
                {contact.phone}
              </a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-3 w-3 shrink-0" aria-hidden />
              {contact.address}
            </li>
            {contact.instagram && (
              <li className="flex items-start gap-2">
                <InstagramIcon className="mt-0.5 h-3 w-3 shrink-0" />
                {contact.instagram}
              </li>
            )}
          </ul>
        </div>
      </Container>

      {/* Bottom bar */}
      <div className="border-t border-beige-300/12">
        <Container className="flex flex-col items-center justify-between gap-3 py-4 sm:flex-row">
          <p className="text-[10px] text-beige-300/55">
            © {new Date().getFullYear()} {brand.name}. All Rights Reserved.
          </p>
          <ul className="flex items-center gap-1.5" aria-label="Accepted payment methods">
            {["VISA", "MASTERCARD", "UPI", "RUPAY", "PAYTM"].map((method) => (
              <li
                key={method}
                className="flex h-5 items-center rounded-[2px] bg-beige-200/90 px-1.5 text-[7px] font-bold tracking-tight text-green-900"
              >
                {method}
              </li>
            ))}
          </ul>
        </Container>
      </div>
    </footer>
  );
}
