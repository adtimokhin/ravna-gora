export const supportedLanguages = [
  { id: "en", title: "English" },
  { id: "sr-cyrl", title: "Serbian (Cyrillic)" },
  { id: "sr-latn", title: "Serbian (Latin)" },
];

export const LANGUAGE_TITLES: Record<string, string> = Object.fromEntries(
  supportedLanguages.map((l) => [l.id, l.title])
);

// Document list preview that always names the document's language, e.g.
// "Home page content (Serbian (Latin))". `titleField` = use that field as the title.
export function languagePreview(fallbackTitle: string, titleField?: string, mediaField?: string) {
  return {
    select: { title: titleField ?? "_type", language: "language", ...(mediaField ? { media: mediaField } : {}) },
    prepare: ({ title, language, media }: { title?: string; language?: string; media?: unknown }) => ({
      title: `${(titleField && title) || fallbackTitle} (${LANGUAGE_TITLES[language ?? "en"] ?? language})`,
      media: media as never,
    }),
  };
}
