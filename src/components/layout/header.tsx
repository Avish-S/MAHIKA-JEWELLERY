import { Container } from "@/components/ui/primitives";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";
import { HeaderActions } from "./header-actions";
import { MobileNav } from "./mobile-nav";
import { NavBar } from "./nav-bar";
import { AnnouncementBar } from "./announcement-bar";
import { InstagramIcon } from "@/components/ui/social-icons";
import { getNavigation, getSettings } from "@/services/cms";
import { Mail } from "lucide-react";

/**
 * Sticky site header (Spec Doc 2A §Header). Three tiers, all content CMS-driven:
 *   1. utility bar — greeting + contact
 *   2. logo bar    — search, wordmark, account actions
 *   3. nav bar     — admin-managed menu
 */
export async function Header() {
  const [settings, nav] = await Promise.all([getSettings(), getNavigation()]);
  const { brand, contact, announcement } = settings;

  return (
    <header className="sticky top-0 z-40">
      {/* Utility bar */}
      <div className="bg-green-900 text-beige-200">
        <Container className="flex h-8 items-center justify-between gap-4">
          <p className="truncate text-[10px] tracking-wide text-beige-300/90">
            {announcement.greeting}
          </p>
          <div className="flex items-center gap-5 text-[10px]">
            <a
              href={`mailto:${contact.email}`}
              className="hidden items-center gap-1.5 transition-colors hover:text-gold-400 sm:flex"
            >
              <Mail className="h-3 w-3" aria-hidden />
              {contact.email}
            </a>
            {contact.instagram && (
              <a
                href={`https://instagram.com/${contact.instagram.replace("@", "")}`}
                target="_blank"
                rel="noreferrer noopener"
                className="flex items-center gap-1.5 transition-colors hover:text-gold-400"
              >
                <InstagramIcon className="h-3 w-3" />
                {contact.instagram}
              </a>
            )}
          </div>
        </Container>
      </div>

      {/* Logo bar */}
      <div className="border-b border-beige-400/40 bg-beige-200">
        <Container className="grid h-20 grid-cols-[auto_1fr_auto] items-center gap-4 lg:grid-cols-3">
          <div className="flex items-center gap-2">
            <MobileNav items={nav.items} brand={brand.name} />
            <SearchBox className="hidden w-full max-w-[260px] lg:block" />
          </div>

          <div className="flex justify-center lg:justify-center">
            <Logo name={brand.name} logo={brand.logo} />
          </div>

          <HeaderActions />
        </Container>
      </div>

      <NavBar items={nav.items} />

      {announcement.enabled && announcement.messages.length > 0 && (
        <AnnouncementBar messages={announcement.messages} />
      )}
    </header>
  );
}
