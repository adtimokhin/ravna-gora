import { defineField, defineType, type FieldDefinition } from "sanity";
import { toTitleCase } from "../../lib/titleCase";
import { buildFieldRegistry, extractPlaceholders, type MessagesTree } from "../../lib/siteText";
import messagesEn from "../../messages/en.json";

// Every field below is GENERATED from the keys of messages/en.json (see
// lib/siteText.ts) — a new key there becomes a new editable field here
// automatically, with no schema changes. Each namespace (nav, home, events,
// ...) becomes one tab; "about" is intentionally excluded (see lib/siteText.ts).
//
// Every field is optional: an empty value falls back to the JSON default
// (merged in i18n/request.ts), so Sanity being empty, unreachable, or wrong
// can never break a page.
function splitCamel(name: string): string {
  return name.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
}

const registry = buildFieldRegistry(messagesEn as MessagesTree);
const namespaces = [...new Set(registry.map((f) => f.path[0]))];

const fields: FieldDefinition[] = registry.map((field) => {
  const title = toTitleCase(splitCamel(field.path.slice(1).join(" ")) || splitCamel(field.path[0]));
  const isPriceField = /price/i.test(field.flatName);
  const description = isPriceField
    ? "Display label only — the amount actually charged is set in Stripe, not here."
    : undefined;

  if (field.kind === "array") {
    return defineField({
      name: field.flatName,
      title,
      description,
      type: "array",
      group: field.path[0],
      of: [{ type: "string" }],
    });
  }

  const defaultValue = field.defaultValue as string;
  const placeholders = extractPlaceholders(defaultValue);
  const long = defaultValue.length > 80;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- shared across the string/text defineField overloads
  const validation = (Rule: any) =>
    Rule.custom((value: string | undefined) => {
      if (!value) return true; // empty → falls back to the JSON default
      for (const p of placeholders) {
        if (!value.includes(p)) return `Must include the placeholder ${p}`;
      }
      return true;
    });
  const common = {
    name: field.flatName,
    title,
    description:
      description ?? (placeholders.size > 0 ? `Must keep the placeholder(s): ${[...placeholders].join(", ")}` : undefined),
    group: field.path[0],
  };

  return long
    ? defineField({ ...common, type: "text", rows: 3, validation })
    : defineField({ ...common, type: "string", validation });
});

export const siteTextType = defineType({
  name: "siteText",
  title: "Site Text",
  type: "document",
  groups: namespaces.map((ns) => ({ name: ns, title: toTitleCase(splitCamel(ns)) })),
  fields: [
    defineField({
      name: "language",
      type: "string",
      readOnly: true,
      hidden: true,
    }),
    ...fields,
  ],
});
