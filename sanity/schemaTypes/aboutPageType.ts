import { languagePreview } from "../languages";
import { defineField, defineType } from "sanity";
import { contentBlockMembers } from "./contentBlocks";

// One per-language document, like homePage — the /about route itself is
// fixed, so there's no slug here. The header picture is the same in every
// language, so it lives in aboutSettings instead.
export const aboutPageType = defineType({
  name: "aboutPage",
  title: "About Page",
  type: "document",
  fields: [
    defineField({
      name: "language",
      type: "string",
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: "heroTitle",
      title: "Hero Title",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "heroSubtitle",
      title: "Hero Subtitle",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "heroImageAlt",
      title: "Hero Image Alt Text",
      type: "string",
    }),
    defineField({
      name: "heroCaption",
      title: "Hero Caption",
      description: "Shown below the hero image on phone screens only.",
      type: "string",
    }),
    defineField({
      name: "content",
      title: "Content",
      type: "array",
      of: contentBlockMembers,
    }),
  ],
  preview: languagePreview("About page content"),
});
