import { getTranslations } from "next-intl/server";
import { Navbar } from "../../components/layout/Navbar";
import { Footer } from "../../components/layout/Footer";
import { CatalogHeader } from "../../components/ui/CatalogHeader";
import { CatalogCard } from "../../components/ui/CatalogCard";
import { urlFor } from "../../../sanity/lib/image";
import { getOrderedEvents, getSiteSettings } from "../../../lib/content";

export const revalidate = 60;

const A = {
  hero: "/images/events-original/1512.avif",
};

export default async function Events({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("events");
  const [events, settings] = await Promise.all([getOrderedEvents(locale), getSiteSettings()]);
  const heroImageUrl = settings?.heroImages?.events
    ? urlFor(settings.heroImages.events).width(1512).auto("format").url()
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
            {events.length === 0 ? (
              <p className="type-body text-gray-2">{t("noEvents")}</p>
            ) : (
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-x-[20px] gap-y-[var(--space-card-v)] w-full">
                {events.map((event) => (
                  <CatalogCard
                    key={event._id}
                    href={`/events/${event.slug}`}
                    title={event.card.title}
                    subtitle={event.card.subtitle}
                    pictureUrl={urlFor(event.card.picture).width(700).auto("format").url()}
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
