// Shared ordering logic for every drag-to-reorder list in Sanity (home sections,
// nav/footer links, events, history articles). An editor's `order` list may be
// missing (not set yet), contain duplicates, or omit items — this always
// produces a safe, complete ordering so nothing can vanish from the site.
//
// Rule: known keys from `order` come first (in that order, de-duplicated),
// then every item NOT mentioned in `order` follows, in its original position.
export function applyOrder<T>(items: T[], order: string[] | undefined | null, keyFn: (item: T) => string): T[] {
  const byKey = new Map(items.map((item) => [keyFn(item), item]));
  const seen = new Set<string>();
  const result: T[] = [];

  for (const key of order ?? []) {
    if (seen.has(key)) continue;
    const item = byKey.get(key);
    if (item === undefined) continue;
    seen.add(key);
    result.push(item);
  }

  for (const item of items) {
    const key = keyFn(item);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(item);
  }

  return result;
}

// Today's default orders. The app renders these when the Sanity order field is
// unset, and the seed writes them, so a seeded list starts out identical.
export const DEFAULT_SECTION_ORDER = ["welcomeQuote", "latestIssue", "about", "recentHistory", "chapters", "membership"];
export const DEFAULT_PRIMARY_ORDER = ["home", "aboutUs", "events", "newspaper", "membership"];
