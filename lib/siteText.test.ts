import { test } from "node:test";
import assert from "node:assert/strict";
import { buildFieldRegistry, mergeSiteTextOverrides, isValidStringOverride, walkLeaves } from "./siteText.ts";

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
