// Seeds the new CMS documents (Site Settings, Site Text x3, About Page x3,
// History nav labels)
// from messages/*.json and the current /public images, linked as
// translations the same way existing event/historyPage/homePage docs are.
//
// Safe by construction:
//   - never overwrites: new docs use createIfNotExists, new fields on
//     existing docs use setIfMissing — an editor's edit always wins.
//   - requires an explicit --dataset, refuses "production" without
//     --allow-production, and supports --dry-run (reads the target dataset to
//     report create / skip / missing fields, but never writes).
//
// Run with:
//   npx sanity exec scripts/seed.ts --with-user-token -- --dataset cms-test [--dry-run]
//   npx sanity exec scripts/seed.ts --with-user-token -- --dataset production --allow-production
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getCliClient } from "sanity/cli";
import { buildFieldRegistry, getValueAtPath, type MessagesTree } from "../lib/siteText.ts";
import messagesEn from "../messages/en.json" with { type: "json" };
import messagesSrCyrl from "../messages/sr-cyrl.json" with { type: "json" };
import messagesSrLatn from "../messages/sr-latn.json" with { type: "json" };

const LOCALES = ["en", "sr-cyrl", "sr-latn"] as const;
type Locale = (typeof LOCALES)[number];

const MESSAGES: Record<Locale, MessagesTree> = {
  en: messagesEn as unknown as MessagesTree,
  "sr-cyrl": messagesSrCyrl as unknown as MessagesTree,
  "sr-latn": messagesSrLatn as unknown as MessagesTree,
};

function key(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 12);
}

function parseArgs() {
  const args = process.argv.slice(2);
  const get = (flag: string) => {
    const i = args.indexOf(flag);
    return i >= 0 ? args[i + 1] : undefined;
  };
  const dataset = get("--dataset");
  const dryRun = args.includes("--dry-run");
  const allowProduction = args.includes("--allow-production");
  if (!dataset) {
    console.error(
      "Usage: npx sanity exec scripts/seed.ts --with-user-token -- --dataset <name> [--dry-run] [--allow-production]"
    );
    process.exit(1);
  }
  if (dataset === "production" && !allowProduction && !dryRun) {
    console.error('Refusing to write to the "production" dataset without --allow-production (--dry-run is always allowed).');
    process.exit(1);
  }
  return { dataset, dryRun, allowProduction };
}

const { dataset, dryRun } = parseArgs();
// getCliClient ignores a `dataset` option (it uses sanity.cli.ts, i.e. the
// env dataset), so the dataset must be applied with withConfig and verified.
const client = getCliClient({ apiVersion: "2024-01-01" }).withConfig({ dataset });
if (client.config().dataset !== dataset) {
  console.error(`Client points at "${client.config().dataset}", not "${dataset}" — aborting.`);
  process.exit(1);
}

if (dryRun) console.log(`[dry-run] against dataset "${dataset}" — no documents will be created or changed.\n`);

const assetCache = new Map<string, string>(); // public-relative path -> asset _id

async function imageField(publicRelPath: string) {
  if (dryRun) return { _type: "image" as const, _dryRunSource: publicRelPath } as never;
  let assetId = assetCache.get(publicRelPath);
  if (!assetId) {
    const absPath = path.join(process.cwd(), "public", publicRelPath);
    const asset = await client.assets.upload("image", fs.createReadStream(absPath), {
      filename: path.basename(absPath),
    });
    assetId = asset._id;
    assetCache.set(publicRelPath, assetId);
  }
  return { _type: "image" as const, asset: { _type: "reference" as const, _ref: assetId } };
}

// Links a set of per-language document IDs as translations of each other,
// exactly like the existing homePage/event/historyPage docs (see
// translation.metadata in Sanity Studio). Idempotent via a fixed _id.
async function linkTranslations(metadataId: string, schemaType: string, idsByLocale: Record<Locale, string>) {
  const doc = {
    _id: metadataId,
    _type: "translation.metadata",
    schemaTypes: [schemaType],
    translations: LOCALES.map((language) => ({
      _key: key(),
      _type: "internationalizedArrayReferenceValue",
      language,
      value: { _type: "reference", _ref: idsByLocale[language], _weak: true, _strengthenOnPublish: { type: schemaType } },
    })),
  };
  const exists = await client.getDocument(metadataId);
  if (exists) {
    console.log(`= translation.metadata "${metadataId}" already exists, skipped`);
    return;
  }
  if (dryRun) {
    console.log(`[dry-run] create translation.metadata "${metadataId}"`);
    return;
  }
  await client.createIfNotExists(doc);
  console.log(`✓ translation.metadata "${metadataId}" created`);
}

async function reportOrPatch(type: string, id: string, missing: Record<string, unknown>) {
  const names = Object.keys(missing);
  if (names.length === 0) {
    console.log(`= ${type} "${id}" already exists, skipped (nothing missing)`);
  } else if (dryRun) {
    console.log(`[dry-run] ${type} "${id}" exists — fields to be set because missing: ${names.join(", ")}`);
  } else {
    await client.patch(id).setIfMissing(missing).commit();
    console.log(`✓ ${type} "${id}" — filled missing fields: ${names.join(", ")}`);
  }
}

const DEFAULT_DONATION_PRESETS = [10, 25, 50, 100];

// ---------------------------------------------------------------------------
// 1. Site Settings (global singleton)
// ---------------------------------------------------------------------------
async function seedSiteSettings() {
  const id = "siteSettings";
  const existing = await client.getDocument(id);

  if (!existing) {
    const doc = {
      _id: id,
      _type: "siteSettings",
      logoDark: await imageField("logo-black.svg"),
      logoLight: await imageField("logo-text-white.svg"),
      shareImage: await imageField("opengraph.png"),
      heroImages: {
        events: await imageField("images/events-original/1512.avif"),
        history: await imageField("images/landing-hero-original/1512.avif"),
        membership: await imageField("images/about-us-section-original/1512.avif"),
        donate: await imageField("images/about-us-section-original/1512.avif"),
        newspaperCatalog: await imageField("images/landing-hero-original/1512.avif"),
      },
      siteIcon: await imageField("icon.png"),
      donationPresetAmounts: DEFAULT_DONATION_PRESETS,
      footerEmail: "contact@ravnagorachetniks.org",
      footerAddressLines: ["1350 Woodview Drive", "Crown Point, Indiana", "46307"],
      // Order fields are intentionally left unset: the app's own default
      // order already equals today's order, so there's nothing to seed.
    };
    if (dryRun) {
      console.log(`[dry-run] create siteSettings "${id}" (images, icon, footer contact, donation presets)`);
    } else {
      await client.createIfNotExists(doc);
      console.log(`✓ siteSettings "${id}" created (or already existed)`);
    }
    return;
  }

  // Existing doc — only fill fields that are still unset, never touch the rest.
  const missing: Record<string, unknown> = {};
  if (!existing.footerEmail) missing.footerEmail = "contact@ravnagorachetniks.org";
  if (!existing.footerAddressLines) missing.footerAddressLines = ["1350 Woodview Drive", "Crown Point, Indiana", "46307"];
  if (!existing.siteIcon) missing.siteIcon = await imageField("icon.png");
  if (!existing.donationPresetAmounts) missing.donationPresetAmounts = DEFAULT_DONATION_PRESETS;
  await reportOrPatch("siteSettings", id, missing);
}

// ---------------------------------------------------------------------------
// 2. Site Text (one per language, fields generated from messages/en.json)
// ---------------------------------------------------------------------------
async function seedSiteText() {
  const registry = buildFieldRegistry(MESSAGES.en);
  const idsByLocale = {} as Record<Locale, string>;

  for (const locale of LOCALES) {
    const id = `siteText-${locale}`;
    idsByLocale[locale] = id;
    const existing = await client.getDocument(id);
    const fields: Record<string, string | string[]> = {};
    for (const field of registry) {
      const value = getValueAtPath(MESSAGES[locale], field.path);
      if (value !== undefined) fields[field.flatName] = value;
    }

    if (!existing) {
      if (dryRun) {
        console.log(`[dry-run] create siteText "${id}" (${Object.keys(fields).length} fields)`);
      } else {
        await client.createIfNotExists({ _id: id, _type: "siteText", language: locale, ...fields });
        console.log(`✓ siteText "${id}" created (or already existed)`);
      }
      continue;
    }

    const missing: Record<string, string | string[]> = {};
    for (const [name, value] of Object.entries(fields)) {
      if (existing[name] == null) missing[name] = value;
    }
    await reportOrPatch("siteText", id, missing);
  }

  await linkTranslations("translation-metadata-siteText", "siteText", idsByLocale);
}

// ---------------------------------------------------------------------------
// 3. About Page (one per language) — body as content blocks, mirroring the
//    static sections the page renders today.
// ---------------------------------------------------------------------------
type AboutBlockDef = { type: "sectionTitle" | "paragraph" | "quote"; messageKey: string };
const ABOUT_CONTENT_DEFS: AboutBlockDef[] = [
  { type: "sectionTitle", messageKey: "aboutMovementHeading" },
  { type: "paragraph", messageKey: "aboutMovementP1" },
  { type: "paragraph", messageKey: "aboutMovementP2" },
  { type: "quote", messageKey: "aboutMovementQuote" },
  { type: "paragraph", messageKey: "aboutMovementP3" },
  { type: "paragraph", messageKey: "aboutMovementP4" },
  { type: "sectionTitle", messageKey: "originsHeading" },
  { type: "paragraph", messageKey: "originsP1" },
  { type: "paragraph", messageKey: "originsP2" },
  { type: "sectionTitle", messageKey: "newspaperHeading" },
  { type: "quote", messageKey: "newspaperQuote" },
  { type: "paragraph", messageKey: "newspaperP1" },
  { type: "paragraph", messageKey: "newspaperP2" },
  { type: "sectionTitle", messageKey: "todayHeading" },
  { type: "paragraph", messageKey: "todayP1" },
  { type: "paragraph", messageKey: "todayP2" },
  { type: "paragraph", messageKey: "todayP3" },
  { type: "paragraph", messageKey: "todayP4" },
  { type: "paragraph", messageKey: "todayP5" },
  { type: "sectionTitle", messageKey: "digitalHeading" },
  { type: "paragraph", messageKey: "digitalP1" },
  { type: "paragraph", messageKey: "digitalP2" },
  { type: "paragraph", messageKey: "digitalP3" },
];

function buildAboutContent(messages: MessagesTree) {
  const about = messages.about as Record<string, string>;
  return ABOUT_CONTENT_DEFS.map((def) => ({
    _key: key(),
    _type: def.type,
    text: about[def.messageKey],
  }));
}

async function seedAboutPage() {
  const idsByLocale = {} as Record<Locale, string>;

  for (const locale of LOCALES) {
    const id = `aboutPage-${locale}`;
    idsByLocale[locale] = id;
    const existing = await client.getDocument(id);
    const about = MESSAGES[locale].about as Record<string, string>;

    if (!existing) {
      if (dryRun) {
        console.log(`[dry-run] create aboutPage "${id}" (hero + ${ABOUT_CONTENT_DEFS.length} content blocks)`);
      } else {
        await client.createIfNotExists({
          _id: id,
          _type: "aboutPage",
          language: locale,
          heroTitle: about.heroTitle,
          heroSubtitle: about.heroSubtitle,
          heroImageAlt: about.heroImageAlt,
          heroCaption: about.heroCaption,
          picture: await imageField("images/about-us-section-original/1512.avif"),
          content: buildAboutContent(MESSAGES[locale]),
        });
        console.log(`✓ aboutPage "${id}" created (or already existed)`);
      }
      continue;
    }

    const missing: Record<string, unknown> = {};
    if (!existing.heroTitle) missing.heroTitle = about.heroTitle;
    if (!existing.heroSubtitle) missing.heroSubtitle = about.heroSubtitle;
    if (!existing.heroImageAlt) missing.heroImageAlt = about.heroImageAlt;
    if (!existing.heroCaption) missing.heroCaption = about.heroCaption;
    if (!existing.content) missing.content = buildAboutContent(MESSAGES[locale]);
    await reportOrPatch("aboutPage", id, missing);
  }

  await linkTranslations("translation-metadata-aboutPage", "aboutPage", idsByLocale);
}

// ---------------------------------------------------------------------------
// 4. History page nav labels — the short names the nav/footer History menu
//    used to hardcode per slug (messages nav.historyLinks.*).
// ---------------------------------------------------------------------------
const HISTORY_NAV_LABEL_KEY_BY_SLUG: Record<string, string> = {
  "serbian-national-movement-in-serbia": "movementInSerbia",
  "foreign-testimonies-about-chetniks-and-general-mihalovic": "testimonies",
  "serbian-national-movement-outside-of-serbia": "movementOutsideSerbia",
  "symbols-and-traditions": "symbolsAndTraditions",
  "celebrations-and-commemorations": "celebrations",
};

async function seedHistoryNavLabels() {
  const pages = await client.fetch<{ _id: string; language?: string; slug?: string; navLabel?: string }[]>(
    `*[_type == "historyPage" && !(_id in path("versions.**"))]{ _id, language, "slug": slug.current, navLabel }`
  );
  for (const page of pages) {
    const labelKey = page.slug ? HISTORY_NAV_LABEL_KEY_BY_SLUG[page.slug] : undefined;
    const locale = (LOCALES as readonly string[]).includes(page.language ?? "") ? (page.language as Locale) : "en";
    const label = labelKey
      ? ((MESSAGES[locale].nav as MessagesTree).historyLinks as Record<string, string>)[labelKey]
      : undefined;
    // Pages without a known short label keep an empty navLabel (nav shows their title).
    await reportOrPatch(`historyPage (${page.language ?? "en"}/${page.slug})`, page._id, !page.navLabel && label ? { navLabel: label } : {});
  }
}

async function main() {
  await seedSiteSettings();
  await seedSiteText();
  await seedAboutPage();
  await seedHistoryNavLabels();
  console.log(dryRun ? "\n[dry-run] done — nothing was written." : "\nDone.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
