// Generates editable Site Text fields from the keys of messages/en.json, and
// merges Sanity overrides back over the JSON at request time. One source of
// truth: a new key in messages/en.json automatically becomes a new editable
// field (see sanity/schemaTypes/textTypes.ts), no schema edits needed. Each key
// lands in exactly one per-page / settings text document (TEXT_SECTIONS); a key
// no section claims lands in the catch-all "General" one.
import { parse, TYPE, type MessageFormatElement } from "@formatjs/icu-messageformat-parser";

// Excluded paths get no Site Text field, because a field would be a dead
// second place to edit the same copy (or copy nothing shows):
//   - "about": lives in the About Page content blocks.
//   - "nav.historyLinks": seeds each History article's navLabel.
//   - home.*: these 14 are rendered from the homePage document; the JSON is
//     only its fallback, so a Site Text edit would never show.
//   - UNUSED: keys no component reads (checked for dynamic keys too). Keys used
//     only by commented-out code that's meant to return (fullPrice, fullFeatures)
//     stay editable. If a component starts using one, delete it from this list.
const HOMEPAGE_DOC_KEYS = [
  "fallbackTitle", "fallbackSubtitle", "welcomeQuote", "latestIssueDesc", "aboutHeading", "aboutP1", "aboutP2",
  "loadMore", "photograph", "photoYear", "membershipHeading", "membershipP1", "membershipP2", "joinCTA",
].map((k) => `home.${k}`);
const UNUSED_KEYS = [
  "footer.pages", "home.openIssueAlt", "home.openArticleAlt", "home.visitAlt",
  ...["editProfile", "security", "twoFactor", "twoFactorDesc", "preferences", "newsletterDelivery", "deleteAccount",
    "deleteAccountDesc", "deleteConfirmPlaceholder", "deleteConfirmButton"].map((k) => `account.${k}`),
  ...["supportingDesc", "fullDesc", "orderSummaryHeading", "paymentDetails", "donationOptional", "donationLineLabel",
    "signInToContinue", "payNow", "reactivateCta", "reactivateSuccess", "switchToThisPlan", "switchSuccessTitle",
    "switchSuccessDesc", "billingAddressHeading", "mailingAddressHeading", "mailingAddressDesc",
    "billingAddressRequired", "mailingAddressRequired", "updatePaymentMethodHeading", "updatePaymentMethodDesc",
    "savePaymentMethod", "backToAccount", "signInToManage", "mailingAddressSaved", "saveMailingAddress"].map(
    (k) => `membership.${k}`
  ),
];
export const EXCLUDED_PATHS = ["about", "nav.historyLinks", ...HOMEPAGE_DOC_KEYS, ...UNUSED_KEYS];

export type MessagesTree = { [key: string]: string | string[] | MessagesTree };

export type FieldDescriptor = {
  /** Dot path into the messages tree, e.g. ["nav", "adminLinks", "studio"] */
  path: string[];
  /** Flat, collision-free Sanity field name, e.g. "nav_adminLinks_studio" */
  flatName: string;
  kind: "string" | "array";
  defaultValue: string | string[];
};

function isLeaf(value: unknown): value is string | string[] {
  return typeof value === "string" || (Array.isArray(value) && value.every((v) => typeof v === "string"));
}

/** Depth-first walk collecting every string / string[] leaf under `tree`. */
export function walkLeaves(tree: MessagesTree, pathPrefix: string[] = []): FieldDescriptor[] {
  const out: FieldDescriptor[] = [];
  for (const [key, value] of Object.entries(tree)) {
    const path = [...pathPrefix, key];
    if (isLeaf(value)) {
      out.push({
        path,
        flatName: path.join("_"),
        kind: Array.isArray(value) ? "array" : "string",
        defaultValue: value,
      });
    } else if (value && typeof value === "object") {
      out.push(...walkLeaves(value as MessagesTree, path));
    }
  }
  return out;
}

/** All editable field descriptors across every non-excluded namespace. */
export function buildFieldRegistry(messagesEn: MessagesTree): FieldDescriptor[] {
  const out: FieldDescriptor[] = [];
  for (const [namespace, value] of Object.entries(messagesEn)) {
    if (value && typeof value === "object" && !Array.isArray(value)) {
      out.push(...walkLeaves(value as MessagesTree, [namespace]));
    }
  }
  return out.filter((field) => {
    const dotted = field.path.join(".");
    return !EXCLUDED_PATHS.some((p) => dotted === p || dotted.startsWith(p + "."));
  });
}

function collectArgs(elements: MessageFormatElement[], out: Set<string>): void {
  for (const el of elements) {
    if (el.type === TYPE.literal || el.type === TYPE.pound) continue;
    out.add(el.type === TYPE.tag ? `<${el.value}>` : `{${el.value}}`);
    if (el.type === TYPE.tag) collectArgs(el.children, out);
    if (el.type === TYPE.select || el.type === TYPE.plural) {
      for (const option of Object.values(el.options)) collectArgs(option.value, out);
    }
  }
}

/**
 * The ICU arguments ({number}) and rich-text tags (<b>) in a message, using the
 * same parser next-intl formats with. null when the text isn't a valid ICU
 * message (e.g. an unbalanced "{" or "<b"), which next-intl would render as
 * the raw key instead of the text.
 */
export function extractPlaceholders(value: string): Set<string> | null {
  try {
    const out = new Set<string>();
    collectArgs(parse(value), out);
    return out;
  } catch {
    return null;
  }
}

function setsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

/** Why `value` can't replace `defaultValue`, or null when it's a safe override. Shared by Studio validation and the runtime merge. */
export function overrideProblem(defaultValue: string, value: string): string | null {
  const got = extractPlaceholders(value);
  if (!got) return 'This text has a formatting error — check that every "{" has a matching "}" and that no "<" is directly followed by a letter.';
  const want = extractPlaceholders(defaultValue) ?? new Set<string>();
  if (!setsEqual(want, got)) {
    return want.size
      ? `Must keep exactly these placeholders, unchanged: ${[...want].join(", ")}`
      : 'Must not contain "{…}" placeholders or "<…>" tags.';
  }
  return null;
}

/** True when `value` is a safe override for a string default (valid ICU, same placeholders). */
export function isValidStringOverride(defaultValue: string, value: string): boolean {
  return overrideProblem(defaultValue, value) === null;
}

// ---------------------------------------------------------------------------
// Which text document each key belongs to. `paths` are dot-path prefixes; the
// longest matching prefix across all sections wins, and a key no section
// matches goes to CATCH_ALL_SECTION. `tabs` work the same way inside a
// section (unmatched keys go to an "Other" tab).
// ---------------------------------------------------------------------------
export type TextTab = { name: string; title: string; paths: string[] };
export type TextSection = {
  /** Sanity document type; documents are `${type}-${locale}`. */
  type: string;
  title: string;
  paths: string[];
  tabs?: TextTab[];
  /** Extra hint on a field, keyed by dot path. */
  notes?: Record<string, string>;
};

const SHARED_WITH_DONATE = "Also shown on the Donate page.";
export const TEXT_SECTIONS: TextSection[] = [
  { type: "homeText", title: "Home page — other texts", paths: ["home"] },
  { type: "eventsText", title: "Events page texts", paths: ["events"] },
  { type: "historyText", title: "History page texts", paths: ["history"] },
  {
    type: "newspaperText",
    title: "Newspaper texts",
    paths: ["newspaperCatalog", "newspaper"],
    tabs: [
      { name: "archive", title: "Archive page", paths: ["newspaperCatalog"] },
      { name: "viewer", title: "Issue reader", paths: ["newspaper"] },
    ],
  },
  {
    type: "membershipText",
    title: "Membership texts",
    paths: ["membership"],
    tabs: [
      {
        name: "plans",
        title: "Plans page",
        paths: ["title", "description", "imageAlt", "supporting", "supportingFeatures", "supportingPrice", "full",
          "fullFeatures", "fullPrice", "perYear", "popularBadge", "editionDigital", "editionPrint", "editionBoth",
          "donateInsteadCta", "continueToPayment", "processing", "checkoutError", "signInRequired", "signInCta",
          "backToPlans"].map((k) => `membership.${k}`),
      },
      {
        name: "current",
        title: "Current member",
        paths: ["currentMembershipLabel", "currentPlanBadge", "currentPlanButtonLabel", "renewsOnLabel",
          "cancelsOnLabel", "cancelMembershipCta", "cancelConfirm", "cancelSuccess", "cancelToSwitch",
          "switchHint"].map((k) => `membership.${k}`),
      },
      { name: "success", title: "Thank-you page", paths: ["successTitle", "successDesc", "successCta"].map((k) => `membership.${k}`) },
    ],
    notes: Object.fromEntries(
      ["continueToPayment", "processing", "checkoutError", "signInRequired", "signInCta", "backToPlans", "successCta"].map(
        (k) => [`membership.${k}`, SHARED_WITH_DONATE]
      )
    ),
  },
  {
    type: "donateText",
    title: "Donate texts",
    // Donate copy lives in the membership namespace in messages/*.json.
    paths: ["donationTitle", "donationDescription", "donationCustom", "chooseAmountLabel", "donationSummary",
      "donationSecureNote", "donationSignInPrompt", "donationAmountRequired", "donationSuccessTitle",
      "donationSuccessDesc"].map((k) => `membership.${k}`),
    tabs: [
      { name: "page", title: "Donate page", paths: ["membership"] },
      { name: "success", title: "Thank-you page", paths: ["membership.donationSuccessTitle", "membership.donationSuccessDesc"] },
    ],
  },
  {
    type: "siteIdentityText",
    title: "Site name & description",
    paths: ["common.siteName", "common.siteTitle", "common.siteDescription", "common.logoAlt"],
  },
  {
    type: "menuFooterText",
    title: "Menu & footer texts",
    paths: ["nav", "footer"],
    tabs: [
      { name: "menu", title: "Menu", paths: ["nav"] },
      { name: "footer", title: "Footer", paths: ["footer"] },
    ],
  },
  {
    type: "accountText",
    title: "Sign-in & account texts",
    paths: ["auth", "account"],
    tabs: [
      { name: "signIn", title: "Sign in & sign up", paths: ["auth"] },
      { name: "account", title: "My account", paths: ["account"] },
    ],
  },
  {
    type: "generalText",
    title: "General texts",
    paths: ["common"],
    tabs: [
      { name: "shared", title: "Shared labels", paths: ["common"] },
      { name: "sitePassword", title: "Site password page", paths: ["sitePassword"] },
    ],
  },
];
export const CATCH_ALL_SECTION = "generalText";

function longestMatch(dotted: string, prefixes: string[]): number {
  let best = -1;
  for (const p of prefixes) {
    if ((dotted === p || dotted.startsWith(p + ".")) && p.length > best) best = p.length;
  }
  return best;
}

/** The text document type a field belongs to (longest matching section prefix, else General). */
export function sectionTypeFor(path: string[], sections: TextSection[] = TEXT_SECTIONS): string {
  const dotted = path.join(".");
  let bestType = CATCH_ALL_SECTION;
  let best = -1;
  for (const section of sections) {
    const len = longestMatch(dotted, section.paths);
    if (len > best) [best, bestType] = [len, section.type];
  }
  return bestType;
}

/** The tab (Studio field group) name for a field inside its section, or "other". */
export function tabFor(section: TextSection, path: string[]): string {
  const dotted = path.join(".");
  let bestName = "other";
  let best = -1;
  for (const tab of section.tabs ?? []) {
    const len = longestMatch(dotted, tab.paths);
    if (len > best) [best, bestName] = [len, tab.name];
  }
  return bestName;
}

/** Registry split per text document type; every field appears in exactly one entry. */
export function fieldsBySection(registry: FieldDescriptor[], sections: TextSection[] = TEXT_SECTIONS) {
  const out: Record<string, FieldDescriptor[]> = Object.fromEntries(sections.map((s) => [s.type, []]));
  for (const field of registry) out[sectionTypeFor(field.path, sections)].push(field);
  return out;
}

/** Fixed document ids of every text document for one language. */
export function textDocIds(locale: string): string[] {
  return TEXT_SECTIONS.map((s) => `${s.type}-${locale}`);
}

/** Reads the value at `path` in a messages tree, e.g. for seeding Site Text from JSON. */
export function getValueAtPath(tree: MessagesTree, path: string[]): string | string[] | undefined {
  let node: unknown = tree;
  for (const key of path) {
    if (!node || typeof node !== "object") return undefined;
    node = (node as MessagesTree)[key];
  }
  return node as string | string[] | undefined;
}

function setAtPath(tree: MessagesTree, path: string[], value: string | string[]): void {
  let node: MessagesTree = tree;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    const next = node[key];
    if (!next || typeof next !== "object" || Array.isArray(next)) {
      node[key] = {};
    }
    node = node[key] as MessagesTree;
  }
  node[path[path.length - 1]] = value;
}

/**
 * Deep-merges non-empty, placeholder-safe overrides from a flattened Sanity
 * "Site Text" document over the JSON messages tree. Never throws: an invalid
 * or missing override is silently ignored and the JSON default is kept, so a
 * bad edit in Sanity can never break a page.
 */
export function mergeSiteTextOverrides(
  messages: MessagesTree,
  overrides: Record<string, unknown> | null | undefined,
  registry: FieldDescriptor[]
): MessagesTree {
  const merged: MessagesTree = JSON.parse(JSON.stringify(messages));
  if (!overrides) return merged;

  for (const field of registry) {
    const raw = overrides[field.flatName];
    if (raw == null) continue;

    if (field.kind === "string") {
      if (typeof raw !== "string" || raw.trim() === "") continue;
      const defaultValue = field.defaultValue as string;
      if (!isValidStringOverride(defaultValue, raw)) continue;
      setAtPath(merged, field.path, raw);
    } else {
      if (!Array.isArray(raw) || raw.length === 0 || !raw.every((v) => typeof v === "string")) continue;
      setAtPath(merged, field.path, raw as string[]);
    }
  }

  return merged;
}
