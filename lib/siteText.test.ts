import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildFieldRegistry,
  mergeSiteTextOverrides,
  isValidStringOverride,
  overrideProblem,
  walkLeaves,
  fieldsBySection,
  sectionTypeFor,
  CATCH_ALL_SECTION,
} from "./siteText.ts";
import messagesEn from "../messages/en.json" with { type: "json" };

const messages = {
  nav: { aboutUs: "About Us", adminLinks: { studio: "Content Studio" }, historyLinks: { celebrations: "Celebrations" } },
  home: { latestIssueHeading: "Latest Issue ({number})" },
  membership: { supportingFeatures: ["A", "B", "C"] },
  about: { aboutMovementP1: "dead text, excluded namespace" },
};

test("walkLeaves flattens nested namespaces with collision-free names", () => {
  const leaves = walkLeaves(messages.nav as never, ["nav"]);
  assert.deepEqual(
    leaves.map((l) => l.flatName).sort(),
    ["nav_aboutUs", "nav_adminLinks_studio", "nav_historyLinks_celebrations"]
  );
});

test("buildFieldRegistry excludes excluded namespaces and sub-paths only", () => {
  const names = buildFieldRegistry(messages as never).map((f) => f.flatName);
  assert.ok(!names.some((n) => n.startsWith("about_")));
  assert.ok(!names.includes("nav_historyLinks_celebrations"));
  assert.ok(names.includes("nav_aboutUs") && names.includes("nav_adminLinks_studio"));
});

test("isValidStringOverride requires the same ICU placeholders", () => {
  assert.equal(isValidStringOverride("Latest Issue ({number})", "Poslednji broj ({number})"), true);
  assert.equal(isValidStringOverride("Latest Issue ({number})", "Latest Issue"), false);
  assert.equal(isValidStringOverride("Latest Issue ({number})", "Issue {other}"), false);
});

test("mergeSiteTextOverrides applies a valid override", () => {
  const registry = buildFieldRegistry(messages as never);
  const merged = mergeSiteTextOverrides(messages as never, { nav_aboutUs: "O nama" }, registry);
  assert.equal((merged as never as typeof messages).nav.aboutUs, "O nama");
});

test("mergeSiteTextOverrides ignores an override that breaks a placeholder", () => {
  const registry = buildFieldRegistry(messages as never);
  const merged = mergeSiteTextOverrides(messages as never, { home_latestIssueHeading: "Broken heading" }, registry);
  assert.equal((merged as never as typeof messages).home.latestIssueHeading, "Latest Issue ({number})");
});

test("mergeSiteTextOverrides ignores empty, missing, and wrong-type overrides", () => {
  const registry = buildFieldRegistry(messages as never);
  const merged = mergeSiteTextOverrides(
    messages as never,
    { nav_aboutUs: "   ", membership_supportingFeatures: "not an array" },
    registry
  );
  assert.equal((merged as never as typeof messages).nav.aboutUs, "About Us");
  assert.deepEqual((merged as never as typeof messages).membership.supportingFeatures, ["A", "B", "C"]);
});

test("mergeSiteTextOverrides applies a valid array override", () => {
  const registry = buildFieldRegistry(messages as never);
  const merged = mergeSiteTextOverrides(messages as never, { membership_supportingFeatures: ["X", "Y"] }, registry);
  assert.deepEqual((merged as never as typeof messages).membership.supportingFeatures, ["X", "Y"]);
});

test("mergeSiteTextOverrides never mutates the input messages tree", () => {
  const registry = buildFieldRegistry(messages as never);
  mergeSiteTextOverrides(messages as never, { nav_aboutUs: "O nama" }, registry);
  assert.equal(messages.nav.aboutUs, "About Us");
});

test("isValidStringOverride rejects text that isn't a valid ICU message, even with matching placeholders", () => {
  assert.equal(isValidStringOverride("Latest Issue ({number})", "ZZ Latest ({number}) {"), false);
  assert.equal(isValidStringOverride("Latest Issue ({number})", "Latest <b ({number})"), false);
  assert.equal(isValidStringOverride("Sign up →", "<b>Sign up</b>"), false); // adds a tag the code doesn't supply
  assert.equal(isValidStringOverride("← Back to sign in", "← Nazad"), true);
  assert.equal(isValidStringOverride("Don't have an account?", "Nemate nalog? Ends on {date} won't"), false);
  assert.equal(isValidStringOverride("Ends on {date} — won't renew", "Ističe {date} — neće se obnoviti"), true);
});

test("mergeSiteTextOverrides ignores an unparsable ICU override (the INVALID_MESSAGE bug)", () => {
  const registry = buildFieldRegistry(messages as never);
  const merged = mergeSiteTextOverrides(messages as never, { home_latestIssueHeading: "ZZ Latest ({number}) {" }, registry);
  assert.equal((merged as never as typeof messages).home.latestIssueHeading, "Latest Issue ({number})");
});

test("overrideProblem explains the rejection for Studio validation", () => {
  assert.match(overrideProblem("Latest Issue ({number})", "Latest {") ?? "", /formatting error/);
  assert.match(overrideProblem("Latest Issue ({number})", "Latest") ?? "", /\{number\}/);
  assert.equal(overrideProblem("Latest Issue ({number})", "Broj ({number})"), null);
});

test("every real message key lands in exactly one text section; unknown keys go to General", () => {
  const registry = buildFieldRegistry(messagesEn as never);
  const bySection = fieldsBySection(registry);
  const placed = Object.values(bySection).flat().map((f) => f.flatName);
  assert.equal(placed.length, registry.length, "no key lost");
  assert.equal(new Set(placed).size, placed.length, "no key shown twice");
  assert.deepEqual(new Set(placed), new Set(registry.map((f) => f.flatName)));
  // A namespace / key nobody assigned falls into Settings > General.
  assert.equal(sectionTypeFor(["brandNewNamespace", "hello"]), CATCH_ALL_SECTION);
  assert.equal(sectionTypeFor(["membership", "brandNewKey"]), "membershipText");
  // Longest prefix wins: donate copy in the membership namespace shows under Donate.
  assert.equal(sectionTypeFor(["membership", "donationTitle"]), "donateText");
  assert.equal(sectionTypeFor(["common", "siteTitle"]), "siteIdentityText");
  assert.equal(sectionTypeFor(["common", "close"]), "generalText");
});

test("excluded keys (homePage-document copy, unused keys) get no field", () => {
  const names = buildFieldRegistry(messagesEn as never).map((f) => f.flatName);
  assert.ok(!names.includes("home_welcomeQuote") && !names.includes("home_joinCTA"));
  assert.ok(!names.includes("footer_pages"));
  assert.ok(names.includes("home_latestIssueHeading") && names.includes("membership_fullPrice"));
});
