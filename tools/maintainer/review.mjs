/**
 * Review is a decision with a trace, not a field somebody typed.
 *
 * Two claims are enforced here rather than in prose:
 * - an item is published only when a NAMED reviewer recorded a decision that
 *   approved exactly the bytes now in the dataset (content hash, not filename);
 * - an approval must answer every checklist question, so "visually fine" cannot
 *   stand in for "the rights actually exist".
 *
 * The log is append-only: a later decision supersedes an earlier one by timestamp,
 * and nothing is deleted, because the question "who approved this, and what did
 * they see" has to stay answerable.
 */

export const REVIEW_DECISIONS = ["APPROVED", "APPROVED_WITH_NOTE", "HOLD", "REJECTED"];

/** The questions a reviewer must actually answer before an image is published. */
export const MEDIA_CHECKLIST = [
  {
    key: "rights",
    question:
      "权利依据成立吗？operator_grant / contributor_grant 要有可出示的授权；开放许可要有署名与条款链接；公有领域要有出处。",
  },
  {
    key: "target",
    question: "它证明的对象具体吗？必须挂在某条规则或某次现场记录上，不能挂给「整个场所」。",
  },
  {
    key: "caption",
    question: "说明只描述画面吗？出现「很好」「地道」「值得来」这类评价即拒。",
  },
  {
    key: "people",
    question: "画面里有没有可辨认的个人、住户门牌、车牌、儿童？有则拒，或先取得同意。",
  },
  {
    key: "source_host",
    question: "是否来自美团、大众点评、小红书、微博等第三方平台？是则拒（不转载，只链接）。",
  },
];

function isNonEmptyString(value) {
  return typeof value === "string" && value.trim().length > 0;
}

function isIso(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value);
}

export function emptyLog() {
  return { schema_version: "petaccess-review-log/1", entries: [] };
}

export function loadLog(raw) {
  if (!raw) return emptyLog();
  const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
  return {
    schema_version: parsed.schema_version ?? "petaccess-review-log/1",
    entries: Array.isArray(parsed.entries) ? parsed.entries : [],
  };
}

/** The most recent decision for one subject, by reviewed_at then order. */
export function latestDecision(log, subjectType, subjectId) {
  const matching = log.entries.filter(
    (entry) => entry.subject_type === subjectType && entry.subject_id === subjectId,
  );
  if (matching.length === 0) return null;
  return matching.reduce((newest, entry) => {
    if (!newest) return entry;
    if (entry.reviewed_at > newest.reviewed_at) return entry;
    return newest;
  }, null);
}

/**
 * The approval that covers exactly these bytes. A re-encoded or replaced file is a
 * different artefact and needs a new decision.
 */
export function approvalFor(log, subjectType, subjectId, contentSha) {
  const matching = log.entries.filter(
    (entry) =>
      entry.subject_type === subjectType &&
      entry.subject_id === subjectId &&
      entry.decision === "APPROVED" &&
      (entry.content_sha256 ?? null) === (contentSha ?? null),
  );
  if (matching.length === 0) return null;
  return latestDecision({ entries: matching }, subjectType, subjectId);
}

/** Every published item whose current bytes carry no approval. */
export function pendingMedia(media, log, shaOf) {
  const pending = [];
  for (const item of media) {
    const sha = shaOf ? shaOf(item) : null;
    if (approvalFor(log, "media", item.media_id, sha)) continue;
    pending.push({ item, contentSha: sha, latest: latestDecision(log, "media", item.media_id) });
  }
  return pending;
}

export function validateLog(log) {
  const errors = [];
  for (const [index, entry] of log.entries.entries()) {
    const at = `entries[${index}]`;
    if (!isNonEmptyString(entry.subject_id)) errors.push(`${at}: subject_id is required`);
    if (!["media", "rule", "observation"].includes(entry.subject_type)) {
      errors.push(`${at}: subject_type must be media, rule or observation`);
    }
    if (!REVIEW_DECISIONS.includes(entry.decision)) {
      errors.push(`${at}: decision must be one of ${REVIEW_DECISIONS.join(", ")}`);
    }
    if (!isNonEmptyString(entry.reviewer)) errors.push(`${at}: a decision must name its reviewer`);
    if (!isIso(entry.reviewed_at)) errors.push(`${at}: a decision must carry reviewed_at`);
    if (entry.decision === "REJECTED" && !isNonEmptyString(entry.note)) {
      errors.push(`${at}: a rejection must say what was wrong`);
    }
    if (entry.decision === "APPROVED" && entry.checks) {
      const unanswered = MEDIA_CHECKLIST.filter((question) => entry.checks[question.key] !== true);
      if (unanswered.length > 0) {
        errors.push(`${at}: approval left ${unanswered.map((q) => q.key).join(", ")} unanswered`);
      }
    }
  }
  return errors;
}

/**
 * Append a decision. Throws instead of writing a decision that could not be defended
 * later: no reviewer, no timestamp, or an approval with an unanswered question.
 */
export function recordDecision(log, decision) {
  const entry = {
    entry_id: `${decision.subjectType}:${decision.subjectId}:${decision.reviewedAt}`,
    subject_type: decision.subjectType,
    subject_id: decision.subjectId,
    decision: decision.decision,
    reviewer: decision.reviewer,
    reviewed_at: decision.reviewedAt,
    note: decision.note ?? null,
    content_sha256: decision.contentSha ?? null,
    checks: decision.checks ?? {},
  };
  const errors = validateLog({ schema_version: log.schema_version, entries: [entry] });
  if (errors.length > 0) {
    throw new Error(`refusing to record a decision that cannot be defended: ${errors.join("; ")}`);
  }
  return {
    schema_version: log.schema_version,
    entries: [...log.entries, entry],
  };
}
