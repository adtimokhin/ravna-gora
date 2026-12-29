import { languagePreview } from "../languages";
import { defineField, defineType } from "sanity";
import { slugIsUniquePerLanguage } from "../lib/slugIsUniquePerLanguage";
import { contentBlockMembers } from "./contentBlocks";

export const historyPageType = defineType({
  name: "historyPage",
  title: "History Page",
  type: "document",
  fields: [
    defineField({
      name: "language",
      type: "string",
      readOnly: true,
      hidden: true,
    }),
    defineField({
      name: "title",
      title: "Title",
      type: "string",
      validation: (r) => r.required(),
    }),
    defineField({
      name: "slug",
      title: "Slug",
      type: "slug",
      options: { source: "title", isUnique: slugIsUniquePerLanguage },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "subtitle",
      title: "Subtitle",
      type: "string",
    }),
    defineField({
      name: "navLabel",
      title: "Nav label",
      type: "string",
      description: "Short name shown in the nav and footer History menus. Leave blank to use the title.",
    }),
    defineField({
      name: "picture",
      title: "Picture",
      type: "image",
      options: { hotspot: true },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "added_at",
      title: "Added At",
      type: "datetime",
      description:
        "Controls display order — the 5 most recent pages (by this date) show on the home page, and it also orders the /history catalog. Pages without a date set here won't appear in either listing.",
      validation: (r) => r.required(),
    }),

    defineField({
      name: "content",
      title: "Content",
      type: "array",
      of: contentBlockMembers,
    }),
  ],
  preview: languagePreview("History article", "title", "picture"),
});
