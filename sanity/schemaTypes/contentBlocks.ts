import { defineArrayMember, defineField } from "sanity";

// Shared with event, historyPage, and aboutPage — the same 5 content block
// types, defined once, so adding a new block type only means editing here,
// the union type in ContentBlocks.tsx, and the renderBlock switch.
export const contentBlockMembers = [
  // 1. Section title
  defineArrayMember({
    name: "sectionTitle",
    title: "Section Title",
    type: "object",
    fields: [
      defineField({
        name: "text",
        type: "string",
        validation: (r) => r.required(),
      }),
    ],
    preview: { select: { title: "text" }, prepare: ({ title }) => ({ title, subtitle: "Section Title" }) },
  }),

  // 2. Paragraph
  defineArrayMember({
    name: "paragraph",
    title: "Paragraph",
    type: "object",
    fields: [
      defineField({
        name: "text",
        type: "text",
        validation: (r) => r.required(),
      }),
    ],
    preview: { select: { title: "text" }, prepare: ({ title }) => ({ title, subtitle: "Paragraph" }) },
  }),

  // 3. Quote
  defineArrayMember({
    name: "quote",
    title: "Quote",
    type: "object",
    fields: [
      defineField({
        name: "text",
        type: "string",
        validation: (r) => r.required(),
      }),
      defineField({
        name: "subtext",
        type: "string",
      }),
    ],
    preview: { select: { title: "text" }, prepare: ({ title }) => ({ title, subtitle: "Quote" }) },
  }),

  // 4. Picture (big)
  defineArrayMember({
    name: "pictureBig",
    title: "Picture (Big)",
    type: "object",
    fields: [
      defineField({
        name: "picture",
        title: "Picture",
        type: "image",
        options: { hotspot: true },
        validation: (r) => r.required(),
      }),
      defineField({
        name: "subtext",
        type: "string",
      }),
    ],
    preview: { select: { media: "picture" }, prepare: ({ media }) => ({ media, subtitle: "Picture (Big)" }) },
  }),

  // 5. Two pictures side-by-side
  defineArrayMember({
    name: "pictureTwoPictures",
    title: "Two Pictures",
    type: "object",
    fields: [
      defineField({
        name: "pictures",
        title: "Pictures",
        type: "array",
        of: [
          defineArrayMember({
            type: "object",
            fields: [
              defineField({
                name: "picture",
                title: "Picture",
                type: "image",
                options: { hotspot: true },
                validation: (r) => r.required(),
              }),
              defineField({
                name: "subtext",
                type: "string",
              }),
            ],
          }),
        ],
        validation: (r) => r.required().min(2).max(2),
      }),
    ],
    preview: { prepare: () => ({ title: "Two Pictures" }) },
  }),
];
