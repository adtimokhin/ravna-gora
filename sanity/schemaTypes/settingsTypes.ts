import { defineArrayMember, defineField, defineType, type FieldDefinition } from "sanity";

// Things that are the same in every language (pictures, order, amounts,
// contact) live here, set once. Each type is a singleton whose _id equals its
// type name (see SINGLETON_TYPES, sanity/structure.ts, lib/content.ts). Every
// field has a fallback in code, so the site renders unchanged until it's set.

const ALL = "(all languages)";

function singleton(name: string, title: string, fields: FieldDefinition[]) {
  return defineType({
    name,
    title: `${title} ${ALL}`,
    type: "document",
    fields,
    preview: { prepare: () => ({ title: `${title} ${ALL}` }) },
  });
}

const heroImage = defineField({
  name: "heroImage",
  title: "Header picture",
  description: "The large picture at the top of the page. Leave empty to use the built-in picture.",
  type: "image",
  options: { hotspot: true },
});
// Order lists point at the English documents; the order applies to every language (slugs are shared).
// Weak references, so an editor can still delete a listed event/article (a dangling entry is skipped).
const ENGLISH_ONLY = { filter: '!defined(language) || language == "en"' };

const PAGE_ORDER_OPTIONS = {
  list: [
    { title: "Home", value: "home" },
    { title: "About Us", value: "aboutUs" },
    { title: "Events", value: "events" },
    { title: "Newspaper", value: "newspaper" },
    { title: "Membership", value: "membership" },
  ],
};

const SECTION_ORDER_OPTIONS = {
  list: [
    { title: "Welcome Quote", value: "welcomeQuote" },
    { title: "Latest Newspaper Issue", value: "latestIssue" },
    { title: "About", value: "about" },
    { title: "Recent History", value: "recentHistory" },
    { title: "Chapters", value: "chapters" },
    { title: "Membership", value: "membership" },
  ],
};

export const settingsTypes = [
  singleton("homeSettings", "Home page section order", [
    defineField({
      name: "sectionOrder",
      title: "Section order",
      description: "Drag to reorder the sections below the home page header. A section left out still shows, after these.",
      type: "array",
      of: [defineArrayMember({ type: "string", options: SECTION_ORDER_OPTIONS })],
      validation: (r) => r.unique(),
    }),
  ]),
  singleton("aboutSettings", "About page picture", [heroImage]),
  singleton("eventsSettings", "Events page picture & order", [
    heroImage,
    defineField({
      name: "eventsOrder",
      title: "Events order",
      description: "Drag to reorder the events list. A newly published event that isn't in this list yet shows first (newest first), above these.",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "event" }], weak: true, options: ENGLISH_ONLY })],
      validation: (r) => r.unique(),
    }),
  ]),
  singleton("historySettings", "History picture & order", [
    heroImage,
    defineField({
      name: "historyOrder",
      title: "History articles order",
      description:
        "Drag to reorder. Used by the History page, the home page's history section, and the History menu in the header and footer. A newly published article that isn't in this list yet shows first (newest first), above these.",
      type: "array",
      of: [defineArrayMember({ type: "reference", to: [{ type: "historyPage" }], weak: true, options: ENGLISH_ONLY })],
      validation: (r) => r.unique(),
    }),
  ]),
  singleton("newspaperSettings", "Newspaper archive picture", [heroImage]),
  singleton("membershipSettings", "Membership page picture", [heroImage]),
  singleton("donateSettings", "Donate page picture & amounts", [
    heroImage,
    defineField({
      name: "donationPresetAmounts",
      title: "Suggested amounts (US dollars)",
      description:
        "The one-click amount buttons, in whole dollars, e.g. 10, 25, 50, 100. Donors can still type any amount from $1 to $10,000, and Stripe charges the amount they confirm.",
      type: "array",
      of: [defineArrayMember({ type: "number", validation: (r) => r.required().integer().min(1).max(10000) })],
    }),
  ]),
  singleton("siteIdentity", "Logos, icon & share picture", [
    defineField({
      name: "logoDark",
      title: "Logo for light backgrounds",
      description: "Shown in the header. Leave empty to use the built-in black logo.",
      type: "image",
    }),
    defineField({
      name: "logoLight",
      title: "Logo for dark backgrounds",
      description: "Shown in the footer. Leave empty to use the built-in white logo.",
      type: "image",
    }),
    defineField({
      name: "siteIcon",
      title: "Browser tab icon",
      description:
        "Square picture shown in browser tabs, bookmarks and on phone home screens. Use at least 512×512. Leave empty to use the built-in icon.",
      type: "image",
    }),
    defineField({
      name: "shareImage",
      title: "Share picture",
      description:
        "Shown when a link to the site is shared on social media or in messages (cropped to 1200×630). Leave empty to use the built-in one.",
      type: "image",
    }),
  ]),
  singleton("menuFooterSettings", "Menu order & contact details", [
    defineField({
      name: "primaryNavOrder",
      title: "Menu link order",
      description:
        "Drag to reorder the main links in the header, the phone menu and the footer. A link left out still shows, after these. (Home isn't in the header bar, and always stays last in the phone menu.)",
      type: "array",
      of: [defineArrayMember({ type: "string", options: PAGE_ORDER_OPTIONS })],
      validation: (r) => r.unique(),
    }),
    defineField({
      name: "footerEmail",
      title: "Contact email",
      description: "Shown in the footer. Leave empty to use contact@ravnagorachetniks.org.",
      type: "string",
      validation: (r) => r.email(),
    }),
    defineField({
      name: "footerAddressLines",
      title: "Postal address",
      description: "Shown in the footer, one line per row (e.g. street / city, state / ZIP).",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
    }),
  ]),
];

export const SINGLETON_TYPES = settingsTypes.map((t) => t.name);
