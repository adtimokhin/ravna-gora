import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";
import { client } from "../sanity/lib/client";
import { buildFieldRegistry, mergeSiteTextOverrides, type MessagesTree } from "../lib/siteText";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !routing.locales.includes(locale as (typeof routing.locales)[number])) {
    locale = routing.defaultLocale;
  }

  const messagesEn = (await import(`../messages/en.json`)).default as MessagesTree;
  const messages: MessagesTree =
    locale === "en" ? messagesEn : (await import(`../messages/${locale}.json`)).default;
  const registry = buildFieldRegistry(messagesEn);

  // Sanity "Site Text" overrides the JSON defaults; if it's unreachable, empty,
  // or returns something unexpected, the JSON messages render unchanged.
  try {
    const overrides = await client.fetch(
      `*[_type == "siteText" && (language == $locale || (!defined(language) && $locale == "en"))][0]`,
      { locale }
    );
    return { locale, messages: mergeSiteTextOverrides(messages, overrides, registry) };
  } catch {
    return { locale, messages };
  }
});
