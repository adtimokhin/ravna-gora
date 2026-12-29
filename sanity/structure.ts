import type { StructureResolver } from "sanity/structure";

// Document types with their own curated entry below, so they don't also show
// (possibly duplicable) in the generic list at the bottom.
const CURATED_TYPES = ["homePage", "aboutPage", "siteText", "siteSettings"];

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      // Home Page — shows all language versions; the plugin adds a language tab inside
      S.listItem()
        .title("Home Page")
        .id("homePage")
        .child(
          S.documentList()
            .title("Home Page")
            .schemaType("homePage")
            .filter('_type == "homePage"')
        ),
      S.listItem()
        .title("About Page")
        .id("aboutPage")
        .child(
          S.documentList()
            .title("About Page")
            .schemaType("aboutPage")
            .filter('_type == "aboutPage"')
        ),
      S.listItem()
        .title("Site Text")
        .id("siteText")
        .child(
          S.documentList()
            .title("Site Text")
            .schemaType("siteText")
            .filter('_type == "siteText"')
        ),
      // Fixed document id — editors can only ever open this one, never create a second.
      S.listItem()
        .title("Site Settings")
        .id("siteSettings")
        .child(S.document().schemaType("siteSettings").documentId("siteSettings")),
      S.divider(),
      // Events and History Pages — the plugin adds a language tab inside each document
      ...S.documentTypeListItems().filter((item) => !CURATED_TYPES.includes(item.getId() ?? "")),
    ]);
