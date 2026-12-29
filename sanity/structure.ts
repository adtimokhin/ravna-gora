import { createElement } from "react";
import type { StructureBuilder, StructureResolver, ListItemBuilder } from "sanity/structure";
import { supportedLanguages } from "./languages";

// Sidebar: one folder per page (in site-menu order) holding everything for
// that page, then SETTINGS for site-wide things. Every text, picture and order
// list has exactly one home here:
//   - "Texts (<language>)" → generated text documents, id `${type}-${locale}`
//     (lib/siteText.ts TEXT_SECTIONS decides which keys each one holds).
//   - "(all languages)" → settings singletons, id = type name
//     (sanity/schemaTypes/settingsTypes.ts).

const texts = (S: StructureBuilder, type: string, label = "Texts"): ListItemBuilder[] =>
  supportedLanguages.map(({ id, title }) =>
    S.listItem()
      .id(`${type}-${id}`)
      .title(`${label} (${title})`)
      .child(S.document().schemaType(type).documentId(`${type}-${id}`).title(`${label} (${title})`))
  );

const singleton = (S: StructureBuilder, type: string, title: string): ListItemBuilder =>
  S.listItem()
    .id(type)
    .title(`${title} (all languages)`)
    .child(S.document().schemaType(type).documentId(type).title(`${title} (all languages)`));

// Per-language documents of one type, e.g. the three Home page content docs.
const perLanguageList = (S: StructureBuilder, type: string, title: string): ListItemBuilder =>
  S.listItem()
    .id(`${type}-list`)
    .title(title)
    .child(S.documentList().title(title).schemaType(type).filter("_type == $type").params({ type }));

const folder = (S: StructureBuilder, id: string, title: string, items: ListItemBuilder[]): ListItemBuilder =>
  S.listItem().id(id).title(title).child(S.list().id(id).title(title).items(items));

const note = (S: StructureBuilder, id: string, title: string, text: string): ListItemBuilder =>
  S.listItem()
    .id(id)
    .title(title)
    .child(
      S.component(() => createElement("p", { style: { padding: "1.5rem", lineHeight: 1.5 } }, text))
        .id(id)
        .title(title)
    );

export const structure: StructureResolver = (S) =>
  S.list()
    .title("Content")
    .items([
      folder(S, "home", "Home", [
        perLanguageList(S, "homePage", "Page content"),
        ...texts(S, "homeText", "Other texts"),
        singleton(S, "homeSettings", "Section order"),
      ]),
      folder(S, "about", "About", [
        perLanguageList(S, "aboutPage", "Page content"),
        singleton(S, "aboutSettings", "Header picture"),
      ]),
      folder(S, "events", "Events", [
        perLanguageList(S, "event", "Events"),
        ...texts(S, "eventsText", "Events page texts"),
        singleton(S, "eventsSettings", "Header picture & events order"),
      ]),
      folder(S, "history", "History", [
        perLanguageList(S, "historyPage", "History articles"),
        ...texts(S, "historyText", "History page texts"),
        singleton(S, "historySettings", "Header picture & articles order"),
      ]),
      folder(S, "newspaper", "Newspaper", [
        ...texts(S, "newspaperText"),
        singleton(S, "newspaperSettings", "Archive header picture"),
        note(
          S,
          "newspaperIssues",
          "Newspaper issues: managed in the site admin",
          "Newspaper issues (PDFs, covers, dates) are uploaded and published from the website's own admin dashboard (Admin → Issues), not here."
        ),
      ]),
      folder(S, "membership", "Membership", [
        ...texts(S, "membershipText"),
        singleton(S, "membershipSettings", "Header picture"),
      ]),
      folder(S, "donate", "Donate", [
        ...texts(S, "donateText"),
        singleton(S, "donateSettings", "Header picture & suggested amounts"),
      ]),
      S.divider(),
      S.listItem()
        .id("settings")
        .title("Settings")
        .child(
          S.list()
            .id("settings")
            .title("Settings")
            .items([
              folder(S, "siteIdentity", "Site identity", [
                ...texts(S, "siteIdentityText", "Site name & description"),
                singleton(S, "siteIdentity", "Logos, browser icon & share picture"),
              ]),
              folder(S, "menuFooter", "Menu & footer", [
                ...texts(S, "menuFooterText", "Menu & footer texts"),
                singleton(S, "menuFooterSettings", "Menu order & contact details"),
              ]),
              folder(S, "account", "Sign-in & account", texts(S, "accountText")),
              folder(S, "general", "General", texts(S, "generalText")),
            ])
        ),
    ]);
