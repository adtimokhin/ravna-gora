import { getTranslations } from "next-intl/server";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { CatalogHeader } from "../../components/ui/CatalogHeader";
import { CatalogCard } from "../../components/ui/CatalogCard";
import { urlFor } from "../../../sanity/lib/image";
import { getOrderedHistoryPages, getSiteSettings } from "../../../lib/content";

export const revalidate = 60;

// Figma MCP asset URL — expires 7 days after generation
// FIXME: no purpose-built header image exists for this catalog page yet — reusing the home page hero as a placeholder
const A = {
  hero: "/images/landing-hero-original/1512.avif",
};

export default async function HistoryCatalog({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("history");
  const [historyPages, settings] = await Promise.all([getOrderedHistoryPages(locale), getSiteSettings()]);
  const heroImageUrl = settings?.heroImages?.history
    ? urlFor(settings.heroImages.history).width(1512).auto("format").url()
    : A.hero;

  return (
    <div className="min-h-screen bg-offwhite-1 flex flex-col">
      <Navbar />

      <main className="flex-1">
        <div className="max-w-[1512px] mx-auto px-4 md:px-6 xl:px-10 pt-[var(--space-8)] flex flex-col gap-[var(--space-8)]">

          <CatalogHeader
            imageSrc={heroImageUrl}
            imageAlt={t("imageAlt")}
            title={t("title")}
            description={t("description")}
          />

          <div className="flex flex-col gap-[var(--space-9)] pb-[var(--space-8)]">
            {historyPages.length === 0 ? (
              <p className="type-body text-gray-2">{t("noPages")}</p>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-x-[20px] gap-y-[var(--space-card-v)] w-full">
                {historyPages.map((page) => (
                  <CatalogCard
                    key={page.slug}
                    href={`/history/${page.slug}`}
                    title={page.title}
                    pictureUrl={urlFor(page.picture).width(700).auto("format").url()}
                  />
                ))}
              </div>
            )}
          </div>

        </div>
      </main>

      <Footer />
    </div>
  );
}
