import test from "node:test";
import assert from "node:assert/strict";

import { buildDisputePackage } from "../../apps/client-h5/src/static/dispute.ts";

// the builder reads terms from localStorage; provide the minimum it needs
globalThis.localStorage = {
  getItem: (key) =>
    key === "petaccess.terms.accepted"
      ? JSON.stringify({ version: "2026-12-07", accepted_at: "2026-12-07T09:00:00" })
      : null,
  setItem: () => {},
};

const draft = {
  placeId: "11111111-1111-4111-8111-111111111111",
  subjectType: "rule",
  subjectId: "33333333-3333-4333-8333-333333333332",
  reasonCode: "out_of_date",
  statement: "该区域的禁入标识已于上月起撤除。",
  filedBy: "管理方",
};

test("a dispute package names the record it challenges", () => {
  const parsed = JSON.parse(buildDisputePackage(draft));
  assert.equal(parsed.schema, "petaccess-dispute/1");
  assert.equal(parsed.dispute.subject_type, "rule");
  assert.equal(parsed.dispute.subject_id, draft.subjectId);
  assert.equal(parsed.dispute.reason_code, "out_of_date");
});

test("a dispute package carries the terms the complainant accepted", () => {
  const parsed = JSON.parse(buildDisputePackage(draft));
  assert.equal(parsed.terms.version, "2026-12-07");
  assert.equal(parsed.not_delivered, true);
});

test("an empty complaint is refused before it becomes a file", () => {
  assert.throws(() => buildDisputePackage({ ...draft, statement: "不服" }), /至少 10 个字/);
});
