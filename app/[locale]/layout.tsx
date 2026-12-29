import { NextIntlClientProvider } from "next-intl";
import { getMessages } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "../../i18n/routing";
import { AuthProvider } from "../components/providers/AuthProvider";
import { DialogProvider } from "../components/providers/DialogProvider";
import { SiteNavProvider } from "../components/providers/SiteNavProvider";
import { getOrderedHistoryPages, getSiteSettings } from "../../lib/content";
import { urlFor } from "../../sanity/lib/image";
import { toTitleCase } from "../../lib/titleCase";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!routing.locales.includes(locale as (typeof routing.locales)[number])) {
    notFound();
  }
  const [messages, historyPages, settings] = await Promise.all([
    getMessages(),
    getOrderedHistoryPages(locale),
    getSiteSettings(),
  ]);
  // Nav label: the editor-set short label, else the article title.
  const historyLinks = historyPages.map((p) => ({ title: p.navLabel || toTitleCase(p.title), href: `/history/${p.slug}` }));
  // Navbar shows the logo up to 101px high; request 2x for sharp retina rendering.
  const logoUrl = settings?.logoDark ? urlFor(settings.logoDark).height(202).auto("format").url() : undefined;

  return (
    <NextIntlClientProvider messages={messages}>
      <SiteNavProvider historyLinks={historyLinks} primaryNavOrder={settings?.primaryNavOrder} logoUrl={logoUrl}>
        <DialogProvider>
          <AuthProvider>{children}</AuthProvider>
        </DialogProvider>
      </SiteNavProvider>
    </NextIntlClientProvider>
  );
}
