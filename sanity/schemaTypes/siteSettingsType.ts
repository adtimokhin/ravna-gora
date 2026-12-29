import { defineArrayMember, defineField, defineType } from "sanity";

// Single global document (fixed id "siteSettings", see sanity/structure.ts) —
// not per-language. Holds the images, contact details, and drag-to-reorder
// lists that apply site-wide, each with a /public fallback in code so the
// site renders unchanged until an editor fills them in.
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

export const siteSettingsType = defineType({
  name: "siteSettings",
  title: "Site Settings",
  type: "document",
  groups: [
    { name: "images", title: "Images", default: true },
    { name: "contact", title: "Contact" },
    { name: "donations", title: "Donations" },
    { name: "order", title: "Ordering" },
  ],
  fields: [
    defineField({
      name: "logoDark",
      title: "Logo (dark, for light backgrounds)",
      description: "Used in the navbar. Falls back to /logo-black.svg when unset.",
      type: "image",
      group: "images",
    }),
    defineField({
      name: "logoLight",
      title: "Logo (light, for dark backgrounds)",
      description: "Used in the footer. Falls back to /logo-text-white.svg when unset.",
      type: "image",
      group: "images",
    }),
    defineField({
      name: "shareImage",
      title: "Share / Social Preview Image",
      description: "Shown when the site is shared on social media. Falls back to /opengraph.png when unset.",
      type: "image",
      group: "images",
    }),
    defineField({
      name: "siteIcon",
      title: "Site Icon (favicon)",
      description:
        "Square image shown in browser tabs, bookmarks, and on phone home screens. Use at least 512×512. Falls back to /icon.png when unset.",
      type: "image",
      group: "images",
    }),
    defineField({
      name: "heroImages",
      title: "Page Hero Images",
      description:
        "Home, About, and individual Events/History pages have their own hero picture field. These cover the remaining listing pages.",
      type: "object",
      group: "images",
      fields: [
        defineField({ name: "events", title: "Events", type: "image", options: { hotspot: true } }),
        defineField({ name: "history", title: "History", type: "image", options: { hotspot: true } }),
        defineField({ name: "membership", title: "Membership", type: "image", options: { hotspot: true } }),
        defineField({ name: "donate", title: "Donate", type: "image", options: { hotspot: true } }),
        defineField({
          name: "newspaperCatalog",
          title: "Newspaper Catalog",
          type: "image",
          options: { hotspot: true },
        }),
      ],
    }),
    defineField({
      name: "footerEmail",
      title: "Footer Contact Email",
      type: "string",
      group: "contact",
    }),
    defineField({
      name: "footerAddressLines",
      title: "Footer Address",
      description: "One line per row, e.g. street / city, state / zip.",
      type: "array",
      group: "contact",
      of: [defineArrayMember({ type: "string" })],
    }),
    defineField({
      name: "donationPresetAmounts",
      title: "Donation Quick Amounts (USD)",
      description:
        "The one-click amounts on the Donate page, in whole dollars. Donors can still type any amount from $1 to $10,000. These are suggestions only — Stripe charges whatever amount the donor confirms.",
      type: "array",
      group: "donations",
      of: [defineArrayMember({ type: "number", validation: (r) => r.required().integer().min(1).max(10000) })],
    }),
    defineField({
      name: "primaryNavOrder",
      title: "Nav & Footer Link Order",
      description: "Drag to reorder. Drives the navbar, the mobile menu, and the footer's page links together.",
      type: "array",
      group: "order",
      of: [defineArrayMember({ type: "string", options: PAGE_ORDER_OPTIONS })],
    }),
    defineField({
      name: "sectionOrder",
      title: "Home Page Section Order",
      description: "Drag to reorder the sections that appear below the home page hero.",
      type: "array",
      group: "order",
      of: [defineArrayMember({ type: "string", options: SECTION_ORDER_OPTIONS })],
    }),
    defineField({
      name: "eventsOrder",
      title: "Events Order",
      description: "Drag to reorder. Drives the /events listing. Events not listed here follow, newest first.",
      type: "array",
      group: "order",
      of: [defineArrayMember({ type: "reference", to: [{ type: "event" }] })],
    }),
    defineField({
      name: "historyOrder",
      title: "History Order",
      description:
        "Drag to reorder. Drives the /history listing, the home page's recent-history section, and the nav/footer History menu. Pages not listed here follow, newest first.",
      type: "array",
      group: "order",
      of: [defineArrayMember({ type: "reference", to: [{ type: "historyPage" }] })],
    }),
  ],
});
