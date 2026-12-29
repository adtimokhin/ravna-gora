import { getRequestConfig } from "next-intl/server";
import { routing } from "./routing";
import { client } from "../sanity/lib/client";
import { buildFieldRegistry, mergeSiteTextOverrides, textDocIds, type MessagesTree } from "../lib/siteText";

export default getRequestConfig(async ({ requestLocale }) => {
  let locale = await requestLocale;
  if (!locale || !routing.locales.includes(locale as (typeof routing.locales)[number])) {
    locale = routing.defaultLocale;
  }

  const messagesEn = (await import(`../messages/en.json`)).default as MessagesTree;
  const messages: MessagesTree =
    locale === "en" ? messagesEn : (await import(`../messages/${locale}.json`)).default;
  const registry = buildFieldRegistry(messagesEn);

  // The per-page/settings text documents override the JSON defaults (each key
  // lives in exactly one of them, so they merge without clashes). If Sanity is
  // unreachable, empty, or returns something unexpected, the JSON renders unchanged.
  try {
    const docs = await client.fetch<Record<string, unknown>[] | null>(`*[_id in $ids]`, { ids: textDocIds(locale) });
    const overrides = Object.assign({}, ...(Array.isArray(docs) ? docs : []));
    return { locale, messages: mergeSiteTextOverrides(messages, overrides, registry) };
  } catch {
    return { locale, messages };
  }
});
