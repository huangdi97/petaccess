/**
 * Dispute and claim intake. Both are packages a person hands over; both land in a
 * registry as PENDING_REVIEW, and neither can publish itself. A maintainer records a
 * decision, and only a decision changes what the dataset shows.
 */
import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";

const DISPUTE_SCHEMA = "petaccess-dispute/1";
const CLAIM_SCHEMA = "petaccess-claim/1";

function readJson(path) {
  if (!existsSync(path)) throw new Error(`no such file: ${path}`);
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`, "utf8");
}

function files(input) {
  return statSync(input).isDirectory()
    ? readdirSync(input)
        .filter((name) => name.endsWith(".json"))
        .map((name) => join(input, name))
    : [input];
}

export function importDisputes(inputPath, registryPath) {
  const registry = existsSync(registryPath)
    ? readJson(registryPath)
    : { registry_version: "petaccess-disputes/1", disputes: [] };
  const seen = new Set(registry.disputes.map((entry) => entry.dedupe_key));
  const imported = [];
  const skipped = [];
  for (const file of files(inputPath)) {
    const document = readJson(file);
    if (document.schema !== DISPUTE_SCHEMA) {
      skipped.push({ file, reason: `unsupported schema ${String(document.schema)}` });
      continue;
    }
    const dispute = document.dispute;
    if (!dispute?.subject_id || !dispute?.statement || !dispute?.reason_code) {
      skipped.push({ file, reason: "dispute needs subject_id, reason_code and statement" });
      continue;
    }
    if (!document.terms?.version) {
      skipped.push({
        file,
        reason: "dispute must carry the terms version the complainant accepted",
      });
      continue;
    }
    const key = [
      dispute.subject_type,
      dispute.subject_id,
      dispute.filed_by ?? "",
      dispute.statement,
    ].join("|");
    if (seen.has(key)) {
      skipped.push({ file, reason: "duplicate dispute" });
      continue;
    }
    seen.add(key);
    imported.push({
      dispute_id: randomUUID(),
      status: "PENDING_REVIEW",
      imported_at: new Date().toISOString(),
      dedupe_key: key,
      terms: document.terms,
      dispute,
    });
  }
  registry.disputes.push(...imported);
  writeJson(registryPath, registry);
  return { imported: imported.length, skipped };
}

export function importClaims(inputPath, registryPath) {
  const registry = existsSync(registryPath)
    ? readJson(registryPath)
    : { registry_version: "petaccess-claims/1", claims: [] };
  const imported = [];
  const skipped = [];
  for (const file of files(inputPath)) {
    const document = readJson(file);
    if (document.schema !== CLAIM_SCHEMA) {
      skipped.push({ file, reason: `unsupported schema ${String(document.schema)}` });
      continue;
    }
    const claim = document.claim;
    if (!claim?.place_id || !claim?.proof) {
      skipped.push({ file, reason: "claim needs place_id and proof" });
      continue;
    }
    imported.push({
      claim_id: randomUUID(),
      status: "PENDING_REVIEW",
      imported_at: new Date().toISOString(),
      claim,
    });
  }
  registry.claims.push(...imported);
  writeJson(registryPath, registry);
  return { imported: imported.length, skipped };
}

/** A decision is a record with a reviewer and a timestamp; nothing else counts. */
export function decideDispute(decisionsPath, { disputeKey, decision, reviewer, at, note }) {
  if (!reviewer || !at) throw new Error("a dispute decision must name its reviewer and time");
  if (!["upheld", "withdrawn", "rejected"].includes(decision)) {
    throw new Error("decision must be upheld, withdrawn or rejected");
  }
  const decisions = existsSync(decisionsPath)
    ? readJson(decisionsPath)
    : { registry_version: "petaccess-dispute-decisions/1", decisions: [] };
  decisions.decisions.push({
    applied_to: disputeKey,
    decision,
    reviewer,
    decided_at: at,
    note: note ?? null,
    digest: createHash("sha256")
      .update(`${disputeKey}|${decision}|${reviewer}|${at}`)
      .digest("hex"),
  });
  writeJson(decisionsPath, decisions);
  return decisions.decisions.length;
}

/** A claim is sustained or rejected by a named reviewer; nothing else publishes it. */
export function decideClaim(decisionsPath, { claimKey, decision, reviewer, at, note }) {
  if (!reviewer || !at) throw new Error("a claim decision must name its reviewer and time");
  if (!["sustained", "rejected"].includes(decision)) {
    throw new Error("decision must be sustained or rejected");
  }
  const decisions = existsSync(decisionsPath)
    ? readJson(decisionsPath)
    : { registry_version: "petaccess-claim-decisions/1", decisions: [] };
  decisions.decisions.push({
    applied_to: claimKey,
    decision,
    reviewer,
    decided_at: at,
    note: note ?? null,
  });
  writeJson(decisionsPath, decisions);
  return decisions.decisions.length;
}
