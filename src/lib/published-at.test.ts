import assert from "node:assert/strict";
import test from "node:test";
import { formatPublishedAt } from "./published-at.ts";

test("formats a UTC instant as Eastern Time with a stable label", () => {
  const result = formatPublishedAt("2026-11-28T05:02:33+00:00");
  assert.deepEqual(result, {
    dateTime: "2026-11-28T05:02:33.000Z",
    label: "Nov 28, 2026 · 12:02 AM ET",
  });
});

test("keeps the Florida calendar day during daylight time", () => {
  const result = formatPublishedAt("2026-07-15T03:30:00Z");
  assert.equal(result?.label, "Jul 14, 2026 · 11:30 PM ET");
  assert.equal(result?.dateTime, "2026-07-15T03:30:00.000Z");
});

test("rolls a late UTC timestamp back to the previous evening in Florida", () => {
  assert.equal(formatPublishedAt("2026-11-27T04:51:03+00:00")?.label, "Nov 26, 2026 · 11:51 PM ET");
});

test("returns null for missing or unparseable values", () => {
  assert.equal(formatPublishedAt(null), null);
  assert.equal(formatPublishedAt(undefined), null);
  assert.equal(formatPublishedAt(""), null);
  assert.equal(formatPublishedAt("not-a-date"), null);
});
