import { defineField, defineType, type FieldDefinition } from "sanity";
import { toTitleCase } from "../../lib/titleCase";
import {
  TEXT_SECTIONS,
  buildFieldRegistry,
  fieldsBySection,
  overrideProblem,
  tabFor,
  type FieldDescriptor,
  type MessagesTree,
  type TextSection,
} from "../../lib/siteText";
import messagesEn from "../../messages/en.json";
import { LANGUAGE_TITLES } from "../languages";

// Every field below is GENERATED from the keys of messages/en.json (see
// lib/siteText.ts): one document type per page / settings section, one
// document per language (id `${type}-${locale}`, see sanity/structure.ts). A
// new key in messages/en.json becomes a new field automatically.
//
// Every field is optional: an empty value falls back to the messages/*.json
// text (merged in i18n/request.ts), so Sanity being empty, unreachable, or
// wrong can never break a page.

// Turns a key like "donateInsteadCta" into "Donate instead button".
function fieldTitle(path: string[]): string {
  const raw = path.slice(1).join(" ") || path[0];
  const words = raw
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/\bCta\b|\bCTA\b/g, "button")
    .replace(/\bAlt\b/g, "image description")
    .replace(/\bDesc\b/g, "description")
    .replace(/\bP(\d)\b/g, "paragraph $1");
  const title = toTitleCase(words);
  return title.charAt(0).toUpperCase() + title.slice(1);
}

function hint(field: FieldDescriptor, section: TextSection): string {
  const current = Array.isArray(field.defaultValue) ? field.defaultValue.join(" · ") : field.defaultValue;
  const parts = [`Default (English): “${current}”. Leave empty to use the default.`];
  const note = section.notes?.[field.path.join(".")];
  if (note) parts.push(note);
  if (/price/i.test(field.flatName)) parts.push("Display label only — the amount actually charged is set in Stripe.");
  return parts.join(" ");
}

function buildField(field: FieldDescriptor, section: TextSection): FieldDefinition {
  const common = {
    name: field.flatName,
    title: fieldTitle(field.path),
    description: hint(field, section),
    ...(section.tabs ? { group: tabFor(section, field.path) } : {}),
  };
  if (field.kind === "array") {
    return defineField({ ...common, type: "array", of: [{ type: "string" }] });
  }
  const defaultValue = field.defaultValue as string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- shared across the string/text defineField overloads
  const validation = (Rule: any) =>
    Rule.custom((value: string | undefined) => (value ? (overrideProblem(defaultValue, value) ?? true) : true));
  return defaultValue.length > 80
    ? defineField({ ...common, type: "text", rows: 3, validation })
    : defineField({ ...common, type: "string", validation });
}

const bySection = fieldsBySection(buildFieldRegistry(messagesEn as MessagesTree));

export const textTypes = TEXT_SECTIONS.map((section) => {
  const fields = bySection[section.type].map((f) => buildField(f, section));
  const usedTabs = new Set(bySection[section.type].map((f) => tabFor(section, f.path)));
  const groups = section.tabs
    ? [
        ...section.tabs.filter((t) => usedTabs.has(t.name)).map((t) => ({ name: t.name, title: t.title })),
        ...(usedTabs.has("other") ? [{ name: "other", title: "Other" }] : []),
      ]
    : undefined;
  return defineType({
    name: section.type,
    title: section.title,
    type: "document",
    groups,
    fields,
    preview: {
      select: { id: "_id" },
      prepare: ({ id }: { id?: string }) => {
        const locale = (id ?? "").replace(/^drafts\./, "").slice(section.type.length + 1);
        return { title: `${section.title} (${LANGUAGE_TITLES[locale] ?? locale})` };
      },
    },
  });
});
