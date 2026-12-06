/**
 * Media review commands: the queue a reviewer works through, and the decision that
 * writes an audit entry. Kept out of cli.mjs so both stay readable.
 */
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { MEDIA_CHECKLIST, loadLog, pendingMedia, recordDecision, validateLog } from "./review.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const REGISTRY = join(REPO, "datasets/fixtures/dev-registry.json");
const LOG = join(REPO, "datasets/fixtures/review-log.json");
const MEDIA_ROOT = join(REPO, "datasets/fixtures");

export function mediaSha(item) {
  if (!item?.url?.startsWith("media/")) return null; // remote media: nothing local to hash
  const path = join(MEDIA_ROOT, item.url);
  if (!existsSync(path)) return null;
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

export function loadRegistry() {
  return JSON.parse(readFileSync(REGISTRY, "utf8"));
}

export function loadReviewLog() {
  return loadLog(existsSync(LOG) ? readFileSync(LOG, "utf8") : null);
}

export function saveReviewLog(log) {
  writeFileSync(LOG, `${JSON.stringify(log, null, 2)}\n`, "utf8");
}

export function allMedia(registry) {
  return registry.candidates.flatMap((candidate) =>
    (candidate.media ?? []).map((item) => ({ item, candidate })),
  );
}

function placeOf(candidate) {
  return candidate.place?.display_name ?? candidate.place?.place_id ?? "unknown place";
}

function target(registry, item) {
  if (item.target_type === "rule") {
    for (const candidate of registry.candidates) {
      const rule = (candidate.rules ?? []).find((entry) => entry.id === item.target_id);
      if (rule) return `规则 ${rule.animal_scope}/${rule.action}/${rule.effect}`;
    }
    return `规则 ${item.target_id}（未找到）`;
  }
  if (item.target_type === "observation") {
    for (const candidate of registry.candidates) {
      const record = (candidate.reality ?? []).find((entry) => entry.reality_id === item.target_id);
      if (record) return `现场记录 ${record.summary ?? record.fact_type}`;
    }
    return `现场记录 ${item.target_id}（未找到）`;
  }
  return "场所头图（不构成证据）";
}

/** The queue: everything whose current bytes have no approval, with its evidence. */
export function reviewQueue() {
  const registry = loadRegistry();
  const log = loadReviewLog();
  const pending = pendingMedia(
    allMedia(registry).map((entry) => entry.item),
    log,
    mediaSha,
  );

  if (pending.length === 0) {
    console.log("QUEUE EMPTY — every published item has an approval for its current bytes.");
    return;
  }
  console.log(`QUEUE ${pending.length} item(s) awaiting review\n`);
  for (const entry of pending) {
    const item = entry.item;
    const candidate = allMedia(registry).find((m) => m.item.media_id === item.media_id)?.candidate;
    console.log(`— media ${item.media_id}`);
    console.log(`  place   : ${placeOf(candidate ?? {})}`);
    console.log(`  role    : ${item.role} · ${target(registry, item)}`);
    console.log(`  file    : ${item.url}  sha256 ${(entry.contentSha ?? "n/a").slice(0, 16)}…`);
    console.log(`  rights  : ${item.rights}${item.license ? ` · ${item.license}` : ""}`);
    console.log(`  credit  : ${item.attribution ?? "（未提供）"}`);
    console.log(`  caption : ${item.caption}`);
    console.log(`  source  : ${item.source_id}`);
    if (entry.latest) {
      console.log(
        `  previous: ${entry.latest.decision} by ${entry.latest.reviewer} at ${entry.latest.reviewed_at}`,
      );
    }
    console.log("  questions:");
    for (const question of MEDIA_CHECKLIST)
      console.log(`    [${question.key}] ${question.question}`);
    console.log("");
  }
  console.log(
    "Record a decision with: review-decide --subject media:<id> --decision approve|note|hold|reject \\",
  );
  console.log(
    '  --reviewer "<name>" --at <ISO> --checks rights,target,caption,people,source_host [--note "..."]',
  );
}

const DECISION_ALIASES = {
  approve: "APPROVED",
  approved: "APPROVED",
  note: "APPROVED_WITH_NOTE",
  hold: "HOLD",
  reject: "REJECTED",
  rejected: "REJECTED",
};

export function reviewDecide({ subject, decision, reviewer, at, note, checks }) {
  const log = loadReviewLog();
  const errors = validateLog(log);
  if (errors.length > 0)
    throw new Error(`review log is already inconsistent: ${errors.join("; ")}`);
  if (!subject?.startsWith("media:")) throw new Error("subject must look like media:<media_id>");
  const mediaId = subject.slice("media:".length);
  const registry = loadRegistry();
  const found = allMedia(registry).find((entry) => entry.item.media_id === mediaId);
  if (!found) throw new Error(`no media with id ${mediaId}`);
  const mapped = DECISION_ALIASES[decision];
  if (!mapped) throw new Error(`decision must be approve, note, hold or reject (got ${decision})`);

  const answered = Object.fromEntries(
    MEDIA_CHECKLIST.map((question) => [
      question.key,
      String(checks).split(",").includes(question.key),
    ]),
  );
  const next = recordDecision(log, {
    subjectType: "media",
    subjectId: mediaId,
    decision: mapped,
    reviewer,
    reviewedAt: at,
    note,
    contentSha: mediaSha(found.item),
    checks: answered,
  });
  saveReviewLog(next);
  console.log(`${mapped} recorded for media ${mediaId} by ${reviewer} at ${at}`);
  console.log("now run: pnpm data:build (the builder refuses media without a matching approval)");
}
