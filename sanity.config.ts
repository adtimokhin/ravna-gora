import { defineConfig } from "sanity";
import { structureTool } from "sanity/structure";
import { documentInternationalization } from "@sanity/document-internationalization";
import { schemaTypes } from "./sanity/schemaTypes";
import { structure } from "./sanity/structure";
import { supportedLanguages } from "./sanity/languages";
import { SINGLETON_TYPES } from "./sanity/schemaTypes/settingsTypes";
import { TEXT_SECTIONS } from "./lib/siteText";

// Documents with fixed ids (one per settings type, one per text type and
// language — see sanity/structure.ts): editors open them from the sidebar, and
// can't create, duplicate or delete them.
const FIXED_ID_TYPES = new Set([...SINGLETON_TYPES, ...TEXT_SECTIONS.map((s) => s.type)]);

export default defineConfig({
  name: "ravna-gora",
  title: "Ravna Gora",
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET!,
  plugins: [
    structureTool({ structure }),
    documentInternationalization({
      supportedLanguages,
      schemaTypes: ["event", "historyPage", "homePage", "aboutPage"],
    }),
  ],
  schema: {
    types: schemaTypes,
    templates: (templates) => templates.filter(({ schemaType }) => !FIXED_ID_TYPES.has(schemaType)),
  },
  document: {
    actions: (actions, { schemaType }) =>
      FIXED_ID_TYPES.has(schemaType)
        ? actions.filter(({ action }) => action !== "duplicate" && action !== "delete")
        : actions,
  },
  basePath: "/studio",
});
