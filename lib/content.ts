import { client } from "../sanity/lib/client";
import { type SanityImage } from "../sanity/lib/image";
import { applyOrder } from "./order";

export type SiteSettings = {
  logoDark?: SanityImage;
  logoLight?: SanityImage;
  shareImage?: SanityImage;
  heroImages?: {
    about?: SanityImage;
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

// The all-language settings live in several singletons (one per page /
// settings folder in Studio, _id = type name — sanity/schemaTypes/settingsTypes.ts);
// this one query reassembles them into a single object. Every call site
// treats a missing doc/field or unreachable Sanity as "use the hardcoded
// fallbacks", never as an error.
const SITE_SETTINGS_QUERY = `{
  "logoDark": *[_id == "siteIdentity"][0].logoDark,
  "logoLight": *[_id == "siteIdentity"][0].logoLight,
  "shareImage": *[_id == "siteIdentity"][0].shareImage,
  "siteIcon": *[_id == "siteIdentity"][0].siteIcon,
  "heroImages": {
    "about": *[_id == "aboutSettings"][0].heroImage,
    "events": *[_id == "eventsSettings"][0].heroImage,
    "history": *[_id == "historySettings"][0].heroImage,
    "membership": *[_id == "membershipSettings"][0].heroImage,
    "donate": *[_id == "donateSettings"][0].heroImage,
    "newspaperCatalog": *[_id == "newspaperSettings"][0].heroImage
  },
  "donationPresetAmounts": *[_id == "donateSettings"][0].donationPresetAmounts,
  "footerEmail": *[_id == "menuFooterSettings"][0].footerEmail,
  "footerAddressLines": *[_id == "menuFooterSettings"][0].footerAddressLines,
  "primaryNavOrder": *[_id == "menuFooterSettings"][0].primaryNavOrder,
  "sectionOrder": *[_id == "homeSettings"][0].sectionOrder
}`;

export async function getSiteSettings(): Promise<SiteSettings | null> {
  try {
    return await client.fetch(SITE_SETTINGS_QUERY);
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
      .fetch<(string | null)[] | null>(`*[_id == "historySettings"][0].historyOrder[]->slug.current`)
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
  return applyOrder(pages, order, (p) => p.slug, "first");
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
      .fetch<(string | null)[] | null>(`*[_id == "eventsSettings"][0].eventsOrder[]->slug.current`)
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
  return applyOrder(events, order, (e) => e.slug, "first");
}
