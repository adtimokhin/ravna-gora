import { client } from "../sanity/lib/client";
import { type SanityImage } from "../sanity/lib/image";
import { applyOrder } from "./order";

export type SiteSettings = {
  logoDark?: SanityImage;
  logoLight?: SanityImage;
  shareImage?: SanityImage;
  heroImages?: {
    events?: SanityImage;
    history?: SanityImage;
    membership?: SanityImage;
    donate?: SanityImage;
    newspaperCatalog?: SanityImage;
  };
  siteIcon?: SanityImage;
  donationPresetAmounts?: number[];
  footerEmail?: string;
  footerAddressLines?: string[];
  primaryNavOrder?: string[];
  sectionOrder?: string[];
};

// Every call site treats an unreachable/missing Site Settings doc as "use the
// hardcoded fallbacks", never as an error — see each field's usage in pages.
export async function getSiteSettings(): Promise<SiteSettings | null> {
  try {
    return await client.fetch(`*[_type == "siteSettings"][0]`);
  } catch {
    return null;
  }
}

export type OrderedHistoryPage = { slug: string; title: string; navLabel?: string; picture: SanityImage };

// Drives the /history catalog, the home page's recent-history section, and
// the nav/footer History menu — one order, one query, shared by all three.
export async function getOrderedHistoryPages(locale: string): Promise<OrderedHistoryPage[]> {
  const [orderSlugs, pages] = await Promise.all([
    client
      .fetch<(string | null)[] | null>(`*[_type == "siteSettings"][0].historyOrder[]->slug.current`)
      .catch((): (string | null)[] | null => null),
    client
      .fetch<OrderedHistoryPage[]>(
        `*[_type == "historyPage" && defined(added_at) && (language == $locale || (!defined(language) && $locale == "en"))] | order(added_at desc) {
          "slug": slug.current, title, navLabel, picture
        }`,
        { locale }
      )
      .catch((): OrderedHistoryPage[] => []),
  ]);
  const order = (orderSlugs ?? []).filter((s): s is string => Boolean(s));
  return applyOrder(pages, order, (p) => p.slug);
}

export type OrderedEvent = {
  _id: string;
  slug: string;
  card: { title: string; subtitle: string; picture: SanityImage };
};

// Drives the /events listing.
export async function getOrderedEvents(locale: string): Promise<OrderedEvent[]> {
  const [orderSlugs, events] = await Promise.all([
    client
      .fetch<(string | null)[] | null>(`*[_type == "siteSettings"][0].eventsOrder[]->slug.current`)
      .catch((): (string | null)[] | null => null),
    client
      .fetch<OrderedEvent[]>(
        `*[_type == "event" && defined(card) && (language == $locale || (!defined(language) && $locale == "en"))] | order(_createdAt desc) {
          _id, "slug": slug.current, card { title, subtitle, picture }
        }`,
        { locale }
      )
      .catch((): OrderedEvent[] => []),
  ]);
  const order = (orderSlugs ?? []).filter((s): s is string => Boolean(s));
  return applyOrder(events, order, (e) => e.slug);
}
