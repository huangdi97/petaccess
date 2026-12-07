import test from "node:test";
import assert from "node:assert/strict";

import {
  latestDecision,
  mergeClaims,
  mergeDisputes,
  subjectExists,
} from "../../tools/dataset-builder/dispute-merge.mjs";

const bucket = {
  places: [{ place_id: "p1" }],
  rules: [{ id: "r1" }],
  reality: [{ reality_id: "o1" }],
  media: [{ media_id: "m1" }],
};

const fixtureDispute = {
  dispute_id: "d1",
  city_id: "demo",
  place_id: "p1",
  subject_type: "rule",
  subject_id: "r1",
  reason_code: "out_of_date",
  statement: "标识已撤除。",
  filed_by: "管理方",
  filed_at: "2026-12-01T00:00:00Z",
  status: "open",
  resolution_note: null,
};

function buckets() {
  return new Map([["demo", structuredClone(bucket)]]);
}

test("a fixture dispute publishes as open without a decision", () => {
  const { published, dropped } = mergeDisputes({
    buckets: buckets(),
    fixtureDisputes: [fixtureDispute],
    registryDisputes: [],
    decisions: [],
  });
  assert.equal(published.length, 1);
  assert.equal(published[0].status, "open");
  assert.equal(dropped.length, 0);
});

test("an upheld decision carries the correction into the published dispute", () => {
  const { published } = mergeDisputes({
    buckets: buckets(),
    fixtureDisputes: [fixtureDispute],
    registryDisputes: [],
    decisions: [
      {
        applied_to: "d1",
        decision: "upheld",
        decided_at: "2026-12-02T00:00:00Z",
        note: "已更正：补充适用范围。",
      },
    ],
  });
  assert.equal(published[0].status, "upheld");
  assert.equal(published[0].resolution_note, "已更正：补充适用范围。");
});

test("a rejected challenge is dropped, not published", () => {
  const { published, dropped } = mergeDisputes({
    buckets: buckets(),
    fixtureDisputes: [fixtureDispute],
    registryDisputes: [],
    decisions: [{ applied_to: "d1", decision: "rejected", decided_at: "2026-12-02T00:00:00Z" }],
  });
  assert.equal(published.length, 0);
  assert.equal(dropped[0].reason, "rejected by reviewer");
});

test("an imported dispute publishes only once it has a decision", () => {
  const entry = {
    dispute_id: "d2",
    city_id: "demo",
    imported_at: "2026-12-03T00:00:00Z",
    dispute: {
      place_id: "p1",
      subject_type: "observation",
      subject_id: "o1",
      reason_code: "not_this_venue",
      statement: "不是这家。",
      filed_by: "访客",
      filed_at: "2026-12-03T00:00:00Z",
    },
  };
  const undecided = mergeDisputes({
    buckets: buckets(),
    fixtureDisputes: [],
    registryDisputes: [entry],
    decisions: [],
  });
  assert.equal(undecided.published.length, 0);

  const decided = mergeDisputes({
    buckets: buckets(),
    fixtureDisputes: [],
    registryDisputes: [entry],
    decisions: [
      { applied_to: "d2", decision: "upheld", decided_at: "2026-12-04T00:00:00Z", note: "已更正" },
    ],
  });
  assert.equal(decided.published.length, 1);
  assert.equal(decided.published[0].status, "upheld");
});

test("a challenge whose subject is gone is dropped with a reason", () => {
  const entry = {
    dispute_id: "d3",
    city_id: "demo",
    imported_at: "2026-12-03T00:00:00Z",
    dispute: {
      place_id: "p1",
      subject_type: "rule",
      subject_id: "gone",
      reason_code: "out_of_date",
      statement: "已撤除。",
      filed_by: "管理方",
      filed_at: "2026-12-03T00:00:00Z",
    },
  };
  const { published, dropped } = mergeDisputes({
    buckets: buckets(),
    fixtureDisputes: [],
    registryDisputes: [entry],
    decisions: [{ applied_to: "d3", decision: "upheld", decided_at: "2026-12-04T00:00:00Z" }],
  });
  assert.equal(published.length, 0);
  assert.match(dropped[0].reason, /subject no longer exists/);
  assert.equal(subjectExists(bucket, { subject_type: "media", subject_id: "nope" }), false);
  assert.equal(subjectExists(bucket, { subject_type: "place", subject_id: "p1" }), true);
});

test("the newest decision wins", () => {
  const newest = latestDecision(
    [
      { applied_to: "d1", decision: "upheld", decided_at: "2026-12-01T00:00:00Z" },
      { applied_to: "d1", decision: "withdrawn", decided_at: "2026-12-05T00:00:00Z" },
    ],
    "d1",
  );
  assert.equal(newest.decision, "withdrawn");
});

const claim = {
  claim_id: "c1",
  imported_at: "2026-12-03T00:00:00Z",
  claim: {
    place_id: "p1",
    claimant: "管理方",
    role: "管理方",
    proof: "官网联系页与回拨电话已核验",
    filed_at: "2026-12-03T00:00:00Z",
  },
};

test("a claim speaks only after a reviewer sustained it", () => {
  const undecided = mergeClaims({ registryClaims: [claim], claimDecisions: [] });
  assert.equal(undecided.published.length, 0);

  const sustained = mergeClaims({
    registryClaims: [claim],
    claimDecisions: [
      {
        applied_to: "c1",
        decision: "sustained",
        reviewer: "lin",
        decided_at: "2026-12-04T00:00:00Z",
      },
    ],
  });
  assert.equal(sustained.published.length, 1);
  assert.equal(sustained.published[0].decided_by, "lin");
  assert.equal(sustained.published[0].claimant, "管理方");
});

test("a rejected claim publishes nothing and says why", () => {
  const rejected = mergeClaims({
    registryClaims: [claim],
    claimDecisions: [
      {
        applied_to: "c1",
        decision: "rejected",
        reviewer: "lin",
        decided_at: "2026-12-04T00:00:00Z",
      },
    ],
  });
  assert.equal(rejected.published.length, 0);
  assert.match(rejected.dropped[0].reason, /rejected/);
});
