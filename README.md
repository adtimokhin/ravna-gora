# Ravna Gora — Pokret Ravne Gore

Website for the Pokret Ravne Gore organization. Built with Next.js App Router, Sanity CMS, Supabase, and Cloudflare R2.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js 16.2.6 (App Router), React 19 |
| Styling | Tailwind CSS v4 (CSS-native config, no `tailwind.config.*`) |
| Language | TypeScript |
| CMS | Sanity v5 (embedded Studio at `/studio`) |
| Database | Supabase (newspaper issue metadata) |
| File storage | Cloudflare R2 via a Cloudflare Worker (PDF files) |
| i18n | next-intl (English, Serbian Cyrillic, Serbian Latin) |
| PDF rendering | pdfjs-dist |
| Deployment | Vercel |

---

## Prerequisites

- Node.js 20+
- A Sanity project (project ID + dataset)
- A Supabase project
- A Cloudflare Worker that proxies R2-stored PDFs

---

## Environment Variables

Create a `.env.local` file in the project root:

```env
# Sanity
NEXT_PUBLIC_SANITY_PROJECT_ID=your_project_id
NEXT_PUBLIC_SANITY_DATASET=production

# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key

# Cloudflare Worker (serves PDFs from R2; handles all Stripe membership flows)
NEXT_PUBLIC_WORKER_URL=https://your-worker.workers.dev

# Supabase service role (admin user-management API routes only)
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

# Stripe price ids (test/live). Client-side price resolution (lib/stripePrices.ts);
# each must also be a key in the Worker's STRIPE_PRICE_MAP secret.
NEXT_PUBLIC_STRIPE_PRICE_SUPPORTING_DIGITAL=price_...
NEXT_PUBLIC_STRIPE_PRICE_SUPPORTING_PRINT=price_...
NEXT_PUBLIC_STRIPE_PRICE_SUPPORTING_BOTH=price_...
NEXT_PUBLIC_STRIPE_PRICE_FULL=price_...
```

> All Stripe secret handling (secret key, webhook secret, checkout & subscription
> lifecycle, account deactivation, gift memberships) lives in the Cloudflare
> Worker. The frontend only calls the Worker's HTTP API with the user's Supabase
> access token.

---

## Getting Started

```bash
npm install
npm run dev       # http://localhost:3000
npm run build     # production build
npm run lint      # ESLint v9
```

---

## Project Structure

```
app/
  [locale]/          # All user-facing routes, scoped by locale
    page.tsx         # Home
    about/           # About page
    events/          # Events listing + detail
    history/         # History article detail
    newspaper/       # In-browser PDF viewer (standalone, no nav)
    newspaper-catalog/  # Archive browser (decade filter + issue grid)
    membership/      # Membership info
    login/           # Auth
    admin/           # Admin UI for managing newspaper issues
  api/
    newspaper/[slug]/  # Redirects to Sanity/R2 PDF URL
  components/
    layout/          # Navbar, Footer
    ui/              # Reusable UI primitives
    content/         # ContentBlocks, block renderers
  globals.css        # All design tokens (@theme, @utility, breakpoints)
  layout.tsx         # Root layout

i18n/
  routing.ts         # Locale config (en, sr-cyrl, sr-latn)
  request.ts         # next-intl server config

messages/
  en.json            # English strings
  sr-cyrl.json       # Serbian Cyrillic strings
  sr-latn.json       # Serbian Latin strings

sanity/
  schemaTypes/       # CMS schema definitions
  lib/client.ts      # Sanity client (CDN-cached)

lib/
  supabase.ts        # Supabase client
  supabase-admin.ts  # Supabase admin client (server-side)
  types.ts           # Shared TypeScript types

scripts/
  to-avif.mjs        # Converts images to AVIF at multiple widths
  pdf-organise.mjs   # Utility for organizing PDF files
```

---

## Pages

| Route | Description |
|---|---|
| `/` | Landing page — hero, latest newspaper card, about section, history grid, chapters, membership CTA |
| `/about` | About the organization |
| `/events` | Grid of upcoming/past events (fetched from Sanity) |
| `/events/[slug]` | Event detail with rich content blocks |
| `/history/[slug]` | History article detail |
| `/newspaper-catalog` | Archive browser — decade filter + issues grid (data from Supabase) |
| `/newspaper/[slug]` | Full-screen PDF viewer — no Navbar/Footer, client component |
| `/membership` | Membership information |
| `/studio/[[...tool]]` | Embedded Sanity Studio |
| `/api/newspaper/[slug]` | API route — resolves slug → PDF URL (Sanity → R2 → dev fallback) |

Every page except `/newspaper/[slug]` and `/studio` wraps content in `<Navbar /> … <Footer />`.

---

## Content Management

Open the embedded Sanity Studio at `http://localhost:3000/studio` (or the production URL) to manage content. Nearly all text and images on the site are editable there — if Sanity is unreachable or a field is left blank, the site falls back to the copy in `messages/*.json` / local images, so editing can never break the live site.

### Studio layout (for editors)

The sidebar has one folder per page, then **Settings** for site-wide things. Every text, picture and order list is editable in exactly one place:

```
Home        Page content (one per language) · Other texts (per language) · Section order (all languages)
About       Page content (one per language) · Header picture (all languages)
Events      Events · Events page texts (per language) · Header picture & events order (all languages)
History     History articles · History page texts (per language) · Header picture & articles order (all languages)
Newspaper   Texts (per language: archive page + issue reader) · Archive header picture (all languages)
            (newspaper issues themselves are managed in the website's admin dashboard)
Membership  Texts (per language: plans, current member, thank-you page) · Header picture (all languages)
Donate      Texts (per language: donate page, thank-you page) · Header picture & suggested amounts (all languages)
──────────
Settings
  Site identity      Site name & description (per language) · Logos, browser icon & share picture (all languages)
  Menu & footer      Menu & footer texts (per language) · Menu order & contact details (all languages)
  Sign-in & account  Texts (per language: sign in & sign up, my account)
  General            Texts (per language: shared labels, site password page, anything new)
```

- **Texts** — each field shows the default English text as a hint; leave a field empty to use the default. Text with a `{something}` placeholder (e.g. `{number}`) must keep it exactly, and `{`/`}` must balance — otherwise the Studio shows an error and the site ignores the edit and keeps the default.
- **Page bodies** (About, each event, each history article) — the `content` field is a list of blocks (heading, paragraph, quote, one picture, two pictures) you can add, remove, edit and drag to reorder.
- **Order lists** — drag to reorder. Anything not in the list still shows: a newly published event or history article appears first (newest first), above the listed ones; a home section or menu link left out appears after them. Deleting a listed event or article is fine — its entry is just skipped.
- **A history article's short name in the History menu** — its `Nav label` field (empty = the article title).
- Prices shown in membership text are just labels — the amount charged is configured in Stripe. Suggested donation amounts are only buttons; the donor confirms the amount on Stripe.

### Schema types

| Type | Purpose |
|---|---|
| `homePage`, `aboutPage`, `event`, `historyPage` | Per-language page content (plugin-linked translations) |
| `homeText`, `eventsText`, `historyText`, `newspaperText`, `membershipText`, `donateText`, `siteIdentityText`, `menuFooterText`, `accountText`, `generalText` | Per-language text documents (id `<type>-<locale>`), fields generated from `messages/en.json` — see `TEXT_SECTIONS` in `lib/siteText.ts` |
| `homeSettings`, `aboutSettings`, `eventsSettings`, `historySettings`, `newspaperSettings`, `membershipSettings`, `donateSettings`, `siteIdentity`, `menuFooterSettings` | All-language singletons (id = type name): pictures, order lists, amounts, contact |

### Content blocks

`event` and `historyPage` documents share a `content` array rendered by `ContentBlocks`. Supported block types:

| `_type` | Component |
|---|---|
| `sectionTitle` | `SectionHeading` |
| `paragraph` | `ParagraphView` |
| `quote` | `QuoteView` |
| `pictureBig` | `PictureBigView` |
| `pictureTwoPictures` | `TwoPicturesView` |

To add a new block type: add it to the schema, the union type in `ContentBlocks.tsx`, the `renderBlock` switch, and a new component in `app/components/ui/`.

Pages render per request; Sanity reads go through the CDN, so a published edit shows up within about a minute.

---

## Newspaper Archive

The archive has two layers:

1. **Metadata** — stored in Supabase (`issues` table, typed in `lib/types.ts`). Each row has `issue_number`, `issue_date`, `slug`, `cover_image_url`, `pdf_object_key`, etc.
2. **PDF files** — stored in Cloudflare R2, served via a Cloudflare Worker at `NEXT_PUBLIC_WORKER_URL`.

The `/api/newspaper/[slug]` route resolves a slug to a PDF in this order:
1. `newspaperIssue` asset in Sanity
2. `currentNewspaper` singleton in Sanity
3. Local dev fallback (hardcoded path — will be removed once CMS is populated)

---

## Internationalization

Three locales are supported: English (`en`), Serbian Cyrillic (`sr-cyrl`), Serbian Latin (`sr-latn`).

The default locale is `en`. All routes are prefixed with the locale (e.g. `/en/events`, `/sr-cyrl/events`). The next-intl middleware handles locale detection and routing (see `proxy.ts`).

Translation strings live in `messages/*.json` and are the fallback for every locale. The per-language text documents in Studio can override any individual string — see "Studio layout" above. The Navbar language toggle moves between locales on the current route.

---

## Design System

All design tokens are **CSS custom properties** in `app/globals.css` — no `tailwind.config.*` file.

**Typography** — use `@utility` composite classes, not raw Tailwind text utilities:

| Class | Role |
|---|---|
| `type-display` | Page titles (Cormorant Garamond 600) |
| `type-h1` – `type-h4` | Headings |
| `type-large` | Prominent labels/dates (Inter 400) |
| `type-body` | Body copy |
| `type-ui-medium` | UI elements (Inter 500) |
| `type-caption`, `type-label`, `type-micro` | Small text |

**Spacing** — use `var(--space-N)` CSS variables (e.g. `gap-[var(--space-4)]`).

**Colors**: `offwhite-1` (#faf4eb), `blue-2` (#153c8c), `blue-1` (#000a1e), `gray-1/2/3`.

**Breakpoints**: phone (default) → `md` (768px) → `xl` (1280px). Use `md:` and `xl:` variants; `lg:` is unused.

---

## Utility Scripts

```bash
npm run to-avif       # Convert images to AVIF at responsive widths
npm run pdf-organise  # Organise and rename PDF files for upload
```

---

## Deployment

The project is deployed to Vercel. Push to `main` triggers a production deployment. Environment variables must be set in the Vercel project settings (matching the `.env.local` keys above).

---

## License

Copyright © Pokret Ravne Gore. All rights reserved.

This source code is publicly viewable but not open source. You may not copy, modify, distribute, or deploy this codebase — in whole or in part — without explicit written permission from the owner.

To request permission, contact: pokretravnegore@gmail.com
