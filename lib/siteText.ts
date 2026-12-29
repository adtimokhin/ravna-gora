// Generates editable "Site Text" fields from the keys of messages/en.json, and
// merges Sanity overrides back over the JSON at request time. One source of
// truth: a new key in messages/en.json automatically becomes a new editable
// field (see sanity/schemaTypes/siteTextType.ts), no schema edits needed.
//
// Excluded paths are edited elsewhere, so Site Text fields for them would be a
// second, dead place to edit the same copy: "about" lives in the About Page
// content blocks, "nav.historyLinks" in each History article's navLabel.
export const EXCLUDED_PATHS = ["about", "nav.historyLinks"];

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

const PLACEHOLDER_RE = /\{[^}]+\}/g;

export function extractPlaceholders(value: string): Set<string> {
  return new Set(value.match(PLACEHOLDER_RE) ?? []);
}

function setsEqual(a: Set<string>, b: Set<string>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

/** True when `value` is a safe override for a string default (same ICU placeholders). */
export function isValidStringOverride(defaultValue: string, value: string): boolean {
  return setsEqual(extractPlaceholders(defaultValue), extractPlaceholders(value));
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
