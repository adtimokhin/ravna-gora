// The original 5 History articles have hand-written short nav/footer labels
// (translated via Site Text's nav.historyLinks.*) instead of their full
// article title — shared by Navbar and Footer so they can't drift apart.
// A history article not in this list (e.g. a new one) falls back to its own
// title.
export const HISTORY_LABEL_KEY_BY_SLUG: Record<string, string> = {
  "serbian-national-movement-in-serbia": "historyLinks.movementInSerbia",
  "foreign-testimonies-about-chetniks-and-general-mihalovic": "historyLinks.testimonies",
  "serbian-national-movement-outside-of-serbia": "historyLinks.movementOutsideSerbia",
  "symbols-and-traditions": "historyLinks.symbolsAndTraditions",
  "celebrations-and-commemorations": "historyLinks.celebrations",
};

export function slugFromHistoryHref(href: string): string {
  return href.replace(/^\/history\//, "");
}
