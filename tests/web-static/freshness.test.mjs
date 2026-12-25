/**
 * Freshness annotates evidence; it must never invent a date or a verdict.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AGING_DAYS,
  FRESH_DAYS,
  daysSince,
  describeFreshness,
  oldestVerification,
} from "../../apps/client-h5/src/static/freshness.ts";

const now = new Date("2026-12-25T00:00:00Z");
const before = (days) => new Date(now.getTime() - days * 86_400_000).toISOString();

test("daysSince is null for absent or invalid dates", () => {
  assert.equal(daysSince(null, now), null);
  assert.equal(daysSince("not-a-date", now), null);
  assert.equal(daysSince(before(10), now), 10);
});

test("levels follow the published thresholds", () => {
  assert.equal(describeFreshness(before(1), now).level, "fresh");
  assert.equal(describeFreshness(before(FRESH_DAYS), now).level, "fresh");
  assert.equal(describeFreshness(before(FRESH_DAYS + 1), now).level, "aging");
  assert.equal(describeFreshness(before(AGING_DAYS), now).level, "aging");
  assert.equal(describeFreshness(before(AGING_DAYS + 1), now).level, "stale");
  assert.equal(describeFreshness(null, now).level, "unknown");
});

test("stale annotations ask for confirmation without changing a verdict", () => {
  const info = describeFreshness(before(500), now);
  assert.match(info.text, /距今 500 天/);
  assert.match(info.text, /建议向管理方确认/);
  assert.equal(info.level, "stale");
  assert.equal(info.verifiedAt, before(500));
});

test("oldestVerification takes the least recently checked governing rule", () => {
  const rules = [
    { last_verified_at: before(10) },
    { last_verified_at: null },
    { last_verified_at: before(400) },
  ];
  const info = oldestVerification(rules, now);
  assert.equal(info.days, 400);
  assert.equal(info.level, "stale");
  assert.equal(oldestVerification([], now).level, "unknown");
});
