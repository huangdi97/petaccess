import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  decideDispute,
  importClaims,
  importDisputes,
} from "../../tools/maintainer/dispute-intake.mjs";

const disputePackage = {
  schema: "petaccess-dispute/1",
  exported_at: "2026-12-07T09:00:00Z",
  dispute: {
    place_id: "place-1",
    subject_type: "rule",
    subject_id: "rule-1",
    reason_code: "out_of_date",
    statement: "该区域的禁入标识已撤除。",
    filed_by: "管理方",
  },
  terms: { version: "2026-12-07", accepted_at: "2026-12-07T09:00:00" },
};

function workspace() {
  const dir = mkdtempSync(join(tmpdir(), "pa-dispute-"));
  return { dir, file: join(dir, "dispute.json"), registry: join(dir, "registry.json") };
}

test("an imported dispute waits for review and keeps the terms version", () => {
  const { dir, file, registry } = workspace();
  writeFileSync(file, JSON.stringify(disputePackage), "utf8");
  const result = importDisputes(file, registry);
  assert.equal(result.imported, 1);
  const stored = JSON.parse(readFileSync(registry, "utf8")).disputes[0];
  assert.equal(stored.status, "PENDING_REVIEW");
  assert.equal(stored.terms.version, "2026-12-07");
  assert.ok(dir);
});

test("a duplicate dispute is skipped, not doubled", () => {
  const { file, registry } = workspace();
  writeFileSync(file, JSON.stringify(disputePackage), "utf8");
  importDisputes(file, registry);
  const again = importDisputes(file, registry);
  assert.equal(again.imported, 0);
  assert.match(again.skipped[0].reason, /duplicate/);
});

test("a dispute without the accepted terms is refused", () => {
  const { dir, registry } = workspace();
  const file = join(dir, "no-terms.json");
  const { terms: _terms, ...rest } = disputePackage;
  writeFileSync(file, JSON.stringify(rest), "utf8");
  const result = importDisputes(file, registry);
  assert.equal(result.imported, 0);
  assert.match(result.skipped[0].reason, /terms/);
});

test("a decision needs a reviewer and a known outcome", () => {
  const { dir } = workspace();
  const decisions = join(dir, "decisions.json");
  assert.throws(
    () => decideDispute(decisions, { disputeKey: "d-1", decision: "upheld" }),
    /reviewer/,
  );
  assert.throws(
    () =>
      decideDispute(decisions, {
        disputeKey: "d-1",
        decision: "maybe",
        reviewer: "lin",
        at: "2026-12-07T10:00:00",
      }),
    /decision must be/,
  );
  decideDispute(decisions, {
    disputeKey: "d-1",
    decision: "upheld",
    reviewer: "lin",
    at: "2026-12-07T10:00:00",
    note: "已更正",
  });
  assert.ok(existsSync(decisions));
});

test("a claim without proof is refused", () => {
  const { dir } = workspace();
  const claim = join(dir, "claim.json");
  writeFileSync(
    claim,
    JSON.stringify({ schema: "petaccess-claim/1", claim: { place_id: "p-1" } }),
    "utf8",
  );
  const result = importClaims(claim, join(dir, "claims.json"));
  assert.equal(result.imported, 0);
  assert.match(result.skipped[0].reason, /proof/);
});
