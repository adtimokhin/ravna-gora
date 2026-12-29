import { test } from "node:test";
import assert from "node:assert/strict";
import { applyOrder } from "./order.ts";

type Item = { key: string };
const items: Item[] = [{ key: "a" }, { key: "b" }, { key: "c" }, { key: "d" }];
const k = (i: Item) => i.key;

test("no order: keeps original order", () => {
  assert.deepEqual(applyOrder(items, undefined, k).map(k), ["a", "b", "c", "d"]);
});

test("full order: reorders exactly as given", () => {
  assert.deepEqual(applyOrder(items, ["d", "b", "a", "c"], k).map(k), ["d", "b", "a", "c"]);
});

test("partial order: unlisted items follow, in original order", () => {
  assert.deepEqual(applyOrder(items, ["c"], k).map(k), ["c", "a", "b", "d"]);
});

test("duplicate entries in order: only the first counts", () => {
  assert.deepEqual(applyOrder(items, ["b", "b", "a"], k).map(k), ["b", "a", "c", "d"]);
});

test("unknown keys in order are ignored", () => {
  assert.deepEqual(applyOrder(items, ["ghost", "b"], k).map(k), ["b", "a", "c", "d"]);
});

test("empty items list returns empty", () => {
  assert.deepEqual(applyOrder([], ["a", "b"], k), []);
});

test('unlisted: "first" puts unlisted items before the listed ones, in original (newest-first) order', () => {
  // items = newest first; "a" and "b" were published after the list was set.
  assert.deepEqual(applyOrder(items, ["d", "c"], k, "first").map(k), ["a", "b", "d", "c"]);
  assert.deepEqual(applyOrder(items, undefined, k, "first").map(k), ["a", "b", "c", "d"]);
  assert.deepEqual(applyOrder(items, ["b", "b", "ghost"], k, "first").map(k), ["a", "c", "d", "b"]);
});
