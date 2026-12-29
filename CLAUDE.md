# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Warning: Non-standard Next.js version

This project uses **Next.js 16.2.6** with **React 19** and **Tailwind CSS v4** — all versions with breaking changes that differ significantly from training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.

## Commands

```bash
npm run dev      # Start dev server
npm run build    # Production build
npm run lint     # Run ESLint (v9, flat config in eslint.config.mjs)
```

Unit tests for the pure CMS logic (Site Text merge, ordering) use Node's built-in runner — no test dependency:

```bash
node --experimental-strip-types --test lib/*.test.ts
```

Those test files import siblings with explicit `.ts` extensions (Node's type stripping needs them), which is why `tsconfig.json` sets `allowImportingTsExtensions` (allowed because `noEmit` is on; Next builds with its own compiler, not `tsc` emit).

## Architecture

**Next.js App Router** project. All routes live under `app/` as `page.tsx` files. Shared UI is in `app/components/` (split into `layout/`, `ui/`, and `content/`).

### Design system

All design tokens are **CSS custom properties** defined in `app/globals.css`, not in a `tailwind.config.*` file. Tailwind v4 picks them up via `@theme` / `@theme inline` blocks.

**Typography** — use the `@utility` composite classes, not raw Tailwind text utilities:

| Class | Font | Role |
|---|---|---|
| `type-display` | Cormorant Garamond 600 | Page titles |
| `type-h1` – `type-h4` | Cormorant Garamond | Headings |
| `type-large` | Inter 400 | Prominent labels/dates |
| `type-body` | Inter 400 | Body copy |
| `type-ui-medium` | Inter 500 | UI elements |
| `type-caption`, `type-label`, `type-micro` | Inter | Small text |

Token sizes are responsive — defined at three breakpoints (phone default, `768px`, `1280px`) inside `@media` blocks in `globals.css`.

**Spacing** — use `var(--space-N)` CSS variables (e.g. `gap-[var(--space-4)]`), not raw pixel values. These are also responsive via `@media` breakpoints.

**Colors** — defined in the `@theme` block:
- `offwhite-1` (`#faf4eb`) — default page background
- `blue-2` (`#153c8c`) — CTAs, navbar/footer accent, links
- `blue-1` (`#000a1e`) — dark navy
- `gray-1/2/3` — text hierarchy

**Breakpoints**: phone (default) → tablet `md` (768px) → desktop `xl` (1280px). The codebase uses `md:` and `xl:` variants; `lg:` is not used.

### Pages

- `/` — Home (`app/page.tsx`): full landing page with hero, latest newspaper card, about section, historical articles grid, chapters list, membership CTA
- `/about` — About page (`app/about/page.tsx`)
- `/events` — Events listing (`app/events/page.tsx`): grid of event cards fetched from Sanity
- `/events/[slug]` — Event detail (`app/events/[slug]/page.tsx`): uses `ContentPageLayout` + `ContentBlocks`
- `/history/[slug]` — History article detail (`app/history/[slug]/page.tsx`): same layout pattern as events
- `/newspaper-catalog` — Archive browser (`app/newspaper-catalog/page.tsx`): decade filter + issues grid
- `/newspaper/[slug]` — PDF viewer (`app/newspaper/[slug]/page.tsx`): full-screen standalone page, **no Navbar/Footer**, client component using `pdfjs-dist`. Fetches PDF via `/api/newspaper/[slug]`
- `/studio/[[...tool]]` — Embedded Sanity Studio
- `/api/newspaper/[slug]` — API route that redirects to the Sanity-hosted PDF URL; falls back to a local file at `/Users/adtimokhin/Desktop/newspaper.pdf` during development (FIXME: remove once CMS is populated)

Every page except the newspaper viewer wraps content in `<Navbar /> … <Footer />`.

### Content pages

Detail pages (`/events/[slug]`, `/history/[slug]`) share a layout: `ContentPageLayout` (hero + narrow content column, first 6 of 12 cols on desktop) and `ContentBlocks` for the body. `ContentBlocks` dispatches on `_type` to one of five block renderers:

| `_type` | Component |
|---|---|
| `sectionTitle` | `SectionHeading` |
| `paragraph` | `ParagraphView` |
| `quote` | `QuoteView` |
| `pictureBig` | `PictureBigView` |
| `pictureTwoPictures` | `TwoPicturesView` |

When adding a new block type, add it to the schema (`sanity/schemaTypes/`), the union type in `ContentBlocks.tsx`, the `renderBlock` switch, and a new UI component in `app/components/ui/`.

### Sanity CMS

The CMS client is in `sanity/lib/client.ts` (CDN-cached, for page fetching) and instantiated directly in the API route without CDN for always-fresh data. Config: `sanity.config.ts`, CLI: `sanity.cli.ts`.

Schema types in `sanity/schemaTypes/`:
- `homePage` — singleton; drives home page content (hero, welcome quote, latest issue, about, membership, chapters)
- `aboutPage` — per-language; hero fields + a `content` block array (same shared blocks as `event`/`historyPage`)
- `event` / `historyPage` — per-language; `title`, `slug`, `subtitle`, `picture` (native Sanity `image`), `card`/preview fields, `content` block array; `historyPage.navLabel` is the optional short name in the nav/footer History menus (blank = title)
- Text documents (`homeText`, `eventsText`, … `generalText`, listed in `TEXT_SECTIONS` in `lib/siteText.ts`) — per-language, fixed id `<type>-<locale>`; one flat field per leaf key of `messages/en.json` (see "Site Text" below)
- Settings singletons (`sanity/schemaTypes/settingsTypes.ts`: `homeSettings`, `aboutSettings`, `eventsSettings`, `historySettings`, `newspaperSettings`, `membershipSettings`, `donateSettings`, `siteIdentity`, `menuFooterSettings`) — all-language, `_id` = type name; pictures (hero images, logos, site icon falling back to `public/icon.png` etc., share image), order lists, donation amounts, footer contact. `getSiteSettings()` in `lib/content.ts` reassembles them into one object with one query

`sanity/structure.ts` lays the Studio out as one folder per page plus a Settings section; fixed-id types are hidden from the create menu and can't be duplicated/deleted (`sanity.config.ts`).

`event`/`historyPage`/`homePage`/`aboutPage` are internationalized via `@sanity/document-internationalization` (one document per language, linked by a `translation.metadata` doc; slugs are shared across a document's language variants). Text documents carry their language in the id instead; settings singletons are not per-language.

Picture fields use Sanity's native `image` type (`urlFor()` from `sanity/lib/image.ts`), not URL strings.

Pages that fetch from Sanity use `export const revalidate = 60` (ISR, 60-second TTL). Every Sanity read used for page rendering is wrapped to fail safe (`.catch(() => null)` or try/catch) so pages keep rendering — using the `messages/*.json` / local-asset fallback — if Sanity is unreachable or a document/field is missing.

### Site Text (`lib/siteText.ts`)

All copy in `messages/*.json` (except `EXCLUDED_PATHS`: the `about` namespace, which moved to `aboutPage.content`, and `nav.historyLinks`, which only seeds `historyPage.navLabel`) is mechanically mirrored into the text document types (`sanity/schemaTypes/textTypes.ts`): `buildFieldRegistry` walks the JSON tree and generates one field per leaf (named `namespace_key_subkey`). `TEXT_SECTIONS` assigns each key to one document by longest dot-path prefix (and to a tab inside it); a key no section claims lands in `generalText` (Settings › General), and a unit test checks no key is lost or shown twice. Adding a new JSON key makes it editable automatically — no schema changes needed. `EXCLUDED_PATHS` also drops the `home.*` keys rendered from the `homePage` document and keys no component reads. This includes the per-language site title/description/name (`common.*`, used by `generateMetadata` in `app/layout.tsx`) and the site-password gate (`sitePassword.*`; the gate lives outside `[locale]` and picks its language from the `redirect` param).

`i18n/request.ts` fetches all text documents for the locale by id (`textDocIds`) and deep-merges non-empty overrides over the JSON messages (`mergeSiteTextOverrides`). Overrides are checked with `@formatjs/icu-messageformat-parser` (the parser next-intl formats with, via `intl-messageformat`) both in the Studio field (`Rule.custom` → `overrideProblem`) and again at merge time: text that doesn't parse as ICU, or whose placeholders/tags differ from the default, is ignored at runtime rather than rendering next-intl's INVALID_MESSAGE key.

### Ordering

Order fields: `homeSettings.sectionOrder` (home page sections), `menuFooterSettings.primaryNavOrder` (nav/footer primary links), `historySettings.historyOrder` / `eventsSettings.eventsOrder` (references to the English documents; slugs are shared, so one order drives every language — the catalog, home section, and nav/footer History submenu). All of them go through `lib/order.ts`'s `applyOrder(items, order, keyFn, unlisted)`: items named in `order` keep that order (duplicates deduped), anything left out keeps rendering in its original order — after the listed ones by default (home sections, menu links), before them for events/history (`"first"`, so a newly published item still appears first, newest first). The event/history references are weak (`weak: true` / `_weak: true`), so a listed document can still be deleted; its dangling entry resolves to null and is filtered out. Leaving an order field unset reproduces today's default order (`_createdAt`/`added_at` descending, or `DEFAULT_SECTION_ORDER` / `DEFAULT_PRIMARY_ORDER` in `lib/order.ts`); the seed writes exactly that order so editors start with a full list to drag.

### Seeding (`scripts/seed.ts`)

Re-runnable: `npx sanity exec scripts/seed.ts --with-user-token -- --dataset <name> [--dry-run] [--allow-production]`. Only creates missing documents (`createIfNotExists`) and fills missing fields (`setIfMissing`) — never overwrites an existing value, so it's safe to run against a dataset an editor has already started customizing.

### Language toggle

Routes are locale-prefixed (`/en`, `/sr-cyrl`, `/sr-latn`) via `next-intl` (`i18n/routing.ts`, `proxy.ts`). The Navbar's language switcher moves between locales on the current route. History links shown in the Navbar/Footer come from one shared fetch (`getOrderedHistoryPages` in `lib/content.ts`, passed down via `SiteNavProvider`/fetched again in the async `Footer`) — there's no separate hardcoded array to keep in sync.

### Assets

All images and icons are **Figma MCP asset URLs** stored in `app/components/assets.ts` and imported by pages. These URLs expire 7 days after generation. Per-page assets are declared as a local `const A = { … }` at the top of the page file with a comment noting the expiry.

The Logo component (`app/components/Logo.tsx`) is assembled from ~8 layered image slices using absolute positioning with percentage insets. It has two variants: `LogoBlack` and `LogoWhite`.
