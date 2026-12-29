import { languagePreview } from "../languages";
import { defineField, defineType } from "sanity";
import { slugIsUniquePerLanguage } from "../lib/slugIsUniquePerLanguage";
import { contentBlockMembers } from "./contentBlocks";

export const eventType = defineType({
  name: "event",
  title: "Event",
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
      name: "picture",
      title: "Picture",
      type: "image",
      options: { hotspot: true },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "card",
      title: "Listing Card Preview",
      description: "Shown on the /events listing page. Event won't appear in the listing until this is filled in.",
      type: "object",
      fields: [
        defineField({
          name: "title",
          title: "Title",
          type: "string",
          validation: (r) => r.required(),
        }),
        defineField({
          name: "subtitle",
          title: "Subtitle",
          type: "string",
          validation: (r) => r.required(),
        }),
        defineField({
          name: "picture",
          title: "Picture",
          type: "image",
          options: { hotspot: true },
          validation: (r) => r.required(),
        }),
      ],
    }),

    defineField({
      name: "content",
      title: "Content",
      type: "array",
      of: contentBlockMembers,
    }),
  ],
  preview: languagePreview("Event", "title", "picture"),
});
