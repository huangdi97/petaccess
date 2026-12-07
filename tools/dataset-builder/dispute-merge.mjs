/**
 * Publishing disputes is a decision, so the merge lives here and is testable without
 * building a dataset: a challenge is published only when a named reviewer decided it,
 * and only while the record it challenges still exists.
 *
 * Rejected challenges disappear; upheld and withdrawn ones are published with their
 * outcome. A challenge whose subject is gone is dropped with a reason rather than
 * published against nothing.
 */
export function subjectExists(bucket, dispute) {
  if (!bucket) return false;
  const target = dispute.subject_type;
  if (target === "rule") return bucket.rules.some((rule) => rule.id === dispute.subject_id);
  if (target === "observation")
    return bucket.reality.some((record) => record.reality_id === dispute.subject_id);
  if (target === "media") return bucket.media.some((item) => item.media_id === dispute.subject_id);
  return bucket.places.some((place) => place.place_id === dispute.subject_id);
}

export function latestDecision(decisions, disputeId) {
  const matching = decisions.filter((entry) => entry.applied_to === disputeId);
  if (matching.length === 0) return null;
  return matching.reduce((newest, entry) =>
    Date.parse(entry.decided_at) >= Date.parse(newest.decided_at) ? entry : newest,
  );
}

/**
 * @param {object} input
 * @param {Map<string, object>} input.buckets  city id → bucket of projected records
 * @param {Array<object>} input.fixtureDisputes  disputes authored directly in fixtures
 * @param {Array<object>} input.registryDisputes  disputes imported from packages
 * @param {Array<object>} input.decisions  reviewer decisions
 */
export function mergeDisputes({ buckets, fixtureDisputes, registryDisputes, decisions }) {
  const published = [];
  const dropped = [];

  const publish = (dispute, decision) => {
    const bucket = buckets.get(dispute.city_id);
    if (!subjectExists(bucket, dispute)) {
      dropped.push({ dispute_id: dispute.dispute_id, reason: "subject no longer exists" });
      return;
    }
    published.push({
      ...dispute,
      status: decision.decision === "rejected" ? "withdrawn" : decision.decision,
      resolution_note: decision.note ?? null,
    });
  };

  for (const dispute of fixtureDisputes) {
    const decision = latestDecision(decisions, dispute.dispute_id);
    if (!decision) {
      published.push(dispute);
      continue;
    }
    if (decision.decision === "rejected") {
      dropped.push({ dispute_id: dispute.dispute_id, reason: "rejected by reviewer" });
      continue;
    }
    published.push({
      ...dispute,
      status: decision.decision,
      resolution_note: decision.note ?? null,
    });
  }

  for (const entry of registryDisputes) {
    const decision = latestDecision(decisions, entry.dispute_id);
    if (!decision) continue; // imported but undecided: nothing to publish
    const dispute = {
      dispute_id: entry.dispute_id,
      place_id: entry.dispute.place_id,
      city_id: entry.city_id ?? "demo",
      subject_type: entry.dispute.subject_type,
      subject_id: entry.dispute.subject_id,
      reason_code: entry.dispute.reason_code,
      statement: entry.dispute.statement,
      filed_by: entry.dispute.filed_by,
      filed_at: entry.dispute.filed_at ?? entry.imported_at,
      status: "open",
      resolution_note: null,
    };
    if (decision.decision === "rejected") {
      dropped.push({ dispute_id: dispute.dispute_id, reason: "rejected by reviewer" });
      continue;
    }
    publish(dispute, decision);
  }

  return { published, dropped };
}

/**
 * A claim becomes an operator statement only when a reviewer sustained it. Anything
 * else stays in the registry: a venue cannot speak for a place by filing a form.
 */
export function mergeClaims({ registryClaims, claimDecisions }) {
  const published = [];
  const dropped = [];
  for (const entry of registryClaims) {
    const decision = latestDecision(claimDecisions, entry.claim_id);
    if (!decision) continue;
    if (decision.decision !== "sustained") {
      dropped.push({ claim_id: entry.claim_id, reason: `${decision.decision} by reviewer` });
      continue;
    }
    published.push({
      statement_id: entry.claim_id,
      place_id: entry.claim.place_id,
      claimant: entry.claim.claimant,
      role: entry.claim.role ?? "管理方",
      statement: entry.claim.proof,
      filed_at: entry.claim.filed_at ?? entry.imported_at,
      decided_by: decision.reviewer,
      decided_at: decision.decided_at,
    });
  }
  return { published, dropped };
}
