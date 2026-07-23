import { Footer } from "@/components/layout/footer";
import { Header } from "@/components/layout/header";
import { PromoPopup } from "@/components/layout/promo-popup";
import { StoreProvider } from "@/components/providers/store";
import { getSettings } from "@/services/cms";

/**
 * The storefront is fully CMS-driven — settings, navigation, footer, homepage
 * sections and content all come from the database, and admin edits must reflect
 * immediately. So render on demand rather than baking pages at build time. This
 * also means the build never depends on the database being reachable, which is
 * essential on Vercel (the build runs before Supabase is necessarily seeded).
 */
export const dynamic = "force-dynamic";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getSettings();

  return (
    <StoreProvider>
      <Header />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer />
      {settings.popup.enabled && <PromoPopup popup={settings.popup} />}
    </StoreProvider>
  );
}
