import test from "node:test";
import assert from "node:assert/strict";

import {
  MEDIA_CHECKLIST,
  approvalFor,
  emptyLog,
  latestDecision,
  loadLog,
  pendingMedia,
  recordDecision,
  validateLog,
} from "../../tools/maintainer/review.mjs";

const allChecks = Object.fromEntries(MEDIA_CHECKLIST.map((q) => [q.key, true]));
const base = {
  subjectType: "media",
  subjectId: "88888888-8888-4888-8888-888888888881",
  decision: "APPROVED",
  reviewer: "lin",
  reviewedAt: "2026-12-07T00:00:00",
  contentSha: "hash-a",
  checks: allChecks,
};

test("an approval only covers the bytes it was given", () => {
  const log = recordDecision(emptyLog(), base);
  assert.ok(approvalFor(log, "media", base.subjectId, "hash-a"));
  assert.equal(approvalFor(log, "media", base.subjectId, "hash-b"), null);
});

test("a replaced file falls back into the queue", () => {
  const log = recordDecision(emptyLog(), base);
  const media = [
    { media_id: base.subjectId, url: "media/a.jpg" },
    { media_id: "other", url: "media/b.jpg" },
  ];
  const shaOf = (item) => (item.media_id === base.subjectId ? "hash-b" : "unapproved");
  const pending = pendingMedia(media, log, shaOf);
  assert.deepEqual(
    pending.map((entry) => entry.item.media_id),
    [base.subjectId, "other"],
  );
});

test("an approval with an unanswered checklist question is refused", () => {
  assert.throws(
    () => recordDecision(emptyLog(), { ...base, checks: { rights: true } }),
    /refusing to record a decision/,
  );
});

test("a rejection without a reason is refused", () => {
  assert.throws(
    () => recordDecision(emptyLog(), { ...base, decision: "REJECTED", note: "" }),
    /rejection must say what was wrong/,
  );
});

test("a decision without a reviewer is refused", () => {
  assert.throws(
    () => recordDecision(emptyLog(), { ...base, reviewer: "" }),
    /must name its reviewer/,
  );
});

test("the newest decision wins, and history is kept", () => {
  let log = recordDecision(emptyLog(), base);
  log = recordDecision(log, {
    ...base,
    decision: "REJECTED",
    note: "住户门牌可辨",
    reviewedAt: "2026-12-08T00:00:00",
  });
  assert.equal(log.entries.length, 2);
  assert.equal(latestDecision(log, "media", base.subjectId).decision, "REJECTED");
  assert.equal(approvalFor(log, "media", base.subjectId, "hash-a").decision, "APPROVED");
});

test("the log survives a round trip through JSON", () => {
  const log = recordDecision(emptyLog(), base);
  const reloaded = loadLog(JSON.stringify(log));
  assert.equal(reloaded.entries.length, 1);
  assert.deepEqual(validateLog(reloaded), []);
});
