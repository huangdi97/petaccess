#!/usr/bin/env node
/**
 * Reviewed registry -> publishable public dataset bundle.
 *
 * The gate is fail-closed: any validation error aborts the build and writes
 * nothing. An unsigned or rejected candidate never reaches a public file, and a
 * rule without a source never reaches a public file either.
 *
 * Steps: normalize -> gate on human decisions -> public projection (whitelist) ->
 * referential + schema validation -> search index -> integrity hashes -> manifest.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { buildSearchIndex } from "../../packages/static-data/src/search.ts";
import { assertValidBundle } from "../../packages/static-data/src/validate.ts";
import { approvalFor, loadLog, validateLog as validateReviewLog } from "../maintainer/review.mjs";
import { mergeClaims, mergeDisputes } from "./dispute-merge.mjs";
import { PUBLIC_SCHEMA_VERSION } from "../../packages/static-data/src/types.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");

const PUBLISHABLE_DECISIONS = new Set(["APPROVED", "APPROVED_WITH_NOTE"]);
const FRESH_DAYS = 180;
const AGING_DAYS = 365;

function arg(name, fallback) {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  return process.argv[index + 1] ?? fallback;
}

const registryPath = resolve(REPO, arg("registry", "datasets/fixtures/dev-registry.json"));
const outDir = resolve(REPO, arg("out", "datasets/public-data"));
const datasetVersion = arg(
  "dataset-version",
  new Date().toISOString().slice(0, 10).replace(/-/g, "."),
);
const sourceCommit = arg("source-commit", null);

const registry = JSON.parse(readFileSync(registryPath, "utf8"));
const publicationStatus = arg(
  "publication-status",
  registry.publication_status ?? "development_fixture",
);
if (!["reviewed", "development_fixture"].includes(publicationStatus)) {
  throw new Error(`unknown publication_status: ${publicationStatus}`);
}
if (publicationStatus === "reviewed" && registry.publication_status !== "reviewed") {
  throw new Error("refusing to publish a development fixture as reviewed public data");
}

const publishedAt = new Date().toISOString().replace(/\.\d{3}Z$/, "Z");
const report = {
  registry: registryPath.replace(REPO + "\\", "").replace(REPO + "/", ""),
  publication_status: publicationStatus,
  dataset_version: datasetVersion,
  candidates_total: registry.candidates.length,
  rules_total: 0,
  rules_published: 0,
  rules_dropped_unsigned_or_rejected: [],
  reality_total: 0,
  reality_published: 0,
  dropped_reality_unpublished: [],
};

const cityBuckets = new Map();

for (const candidate of registry.candidates) {
  const place = projectPlace(candidate.place);
  const bucket = cityBuckets.get(place.city_id) ?? newCity(place.city_id);
  cityBuckets.set(place.city_id, bucket);
  bucket.places.push(place);
  bucket.zones.push(...(candidate.zones ?? []).map(projectZone));
  bucket.sources.push(...(candidate.sources ?? []).map(projectSource));

  for (const rule of candidate.rules ?? []) {
    report.rules_total += 1;
    const decision = rule.decision?.final_decision;
    if (!PUBLISHABLE_DECISIONS.has(decision)) {
      report.rules_dropped_unsigned_or_rejected.push({
        rule_id: rule.id,
        decision: decision ?? "MISSING",
      });
      continue;
    }
    if (publicationStatus === "reviewed" && !rule.decision?.reviewer) {
      throw new Error(`rule ${rule.id} is marked APPROVED without a named reviewer`);
    }

    bucket.rules.push(projectRule(rule, publicationStatus));
    report.rules_published += 1;
  }

  if (publicationStatus === "reviewed") {
    for (const item of [
      ...(candidate.facilities ?? []),
      ...(candidate.reality ?? []).filter((r) => r.publishable),
    ]) {
      if (
        !item.decision?.reviewer?.trim() ||
        !PUBLISHABLE_DECISIONS.has(item.decision.final_decision) ||
        !item.decision.reviewed_at ||
        !item.source_id ||
        !(candidate.sources ?? []).some((s) => s.source_id === item.source_id)
      )
        throw new Error(
          "Reviewed facility or observation requires an individual decision and matching source",
        );
    }
  }
  for (const reality of candidate.reality ?? []) {
    report.reality_total += 1;
    if (!reality.publishable || !reality.source_id) {
      report.dropped_reality_unpublished.push({
        reality_id: reality.reality_id,
        publishable: reality.publishable === true,
      });
      continue;
    }
    bucket.reality.push(projectReality(reality, publishedAt));
    report.reality_published += 1;
  }

  bucket.facilities.push(...(candidate.facilities ?? []).map(projectFacility));
  bucket.evidence.push(...(candidate.evidence ?? []).map(projectEvidence));
  bucket.media.push(...(candidate.media ?? []).map(projectMedia));
  bucket.disputes.push(...(candidate.disputes ?? []).map(projectDispute));
  bucket.operatorStatements.push(
    ...(candidate.operator_statements ?? []).map(projectOperatorStatement),
  );
}

// A published item carries the reviewer and the date of a recorded decision, never
// a typed string: without an approval covering these exact bytes it never publishes.
const fixturesRoot = resolve(REPO, "datasets/fixtures");
const reviewLogPath = join(fixturesRoot, "review-log.json");
const reviewLog = loadLog(existsSync(reviewLogPath) ? readFileSync(reviewLogPath, "utf8") : null);
const reviewLogErrors = validateReviewLog(reviewLog);
if (reviewLogErrors.length > 0) {
  throw new Error(`review log is inconsistent: ${reviewLogErrors.join("; ")}`);
}
// Disputes publish only through a decision, and only while their subject exists.
const decisionsPath = join(REPO, "datasets/registry/dispute-decisions.json");
const disputeDecisions = existsSync(decisionsPath)
  ? (JSON.parse(readFileSync(decisionsPath, "utf8")).decisions ?? [])
  : [];
const registryDisputesPath = join(REPO, "datasets/registry/disputes.json");
const registryDisputes = existsSync(registryDisputesPath)
  ? (JSON.parse(readFileSync(registryDisputesPath, "utf8")).disputes ?? [])
  : [];
const fixtureDisputes = [];
for (const [cityId, bucket] of cityBuckets.entries()) {
  for (const dispute of bucket.disputes) fixtureDisputes.push({ ...dispute, city_id: cityId });
  bucket.disputes = [];
}
const mergedDisputes = mergeDisputes({
  buckets: cityBuckets,
  fixtureDisputes,
  registryDisputes,
  decisions: disputeDecisions,
});
for (const dispute of mergedDisputes.published) {
  cityBuckets.get(dispute.city_id)?.disputes.push(dispute);
}
const claimsRegistryPath = join(REPO, "datasets/registry/claims.json");
const claimDecisionsPath = join(REPO, "datasets/registry/claim-decisions.json");
const registryClaims = existsSync(claimsRegistryPath)
  ? (JSON.parse(readFileSync(claimsRegistryPath, "utf8")).claims ?? [])
  : [];
const claimDecisions = existsSync(claimDecisionsPath)
  ? (JSON.parse(readFileSync(claimDecisionsPath, "utf8")).decisions ?? [])
  : [];
const mergedClaims = mergeClaims({ registryClaims, claimDecisions });
for (const statement of mergedClaims.published) {
  const cityId = statement.city_id ?? "demo";
  cityBuckets.get(cityId)?.operatorStatements.push(statement);
}
if (mergedClaims.dropped.length > 0) {
  console.log(`claims dropped: ${mergedClaims.dropped.length}`);
}

if (mergedDisputes.dropped.length > 0) {
  console.log(`disputes dropped: ${mergedDisputes.dropped.length}`);
}

for (const bucket of cityBuckets.values()) {
  for (const media of bucket.media) {
    const sha256 = media.url.startsWith("media/")
      ? createHash("sha256")
          .update(readFileSync(join(fixturesRoot, media.url)))
          .digest("hex")
      : null;
    const approval = approvalFor(reviewLog, "media", media.media_id, sha256);
    if (!approval) {
      throw new Error(
        `media ${media.media_id} has no recorded approval for its current bytes. ` +
          "Run: node --experimental-strip-types tools/maintainer/cli.mjs review-queue",
      );
    }
    media.reviewer = approval.reviewer;
    media.reviewed_at = approval.reviewed_at;
  }
}

const files = new Map();
const manifestFiles = [];
const coverage = {
  cities: cityBuckets.size,
  places: 0,
  rules: 0,
  reality_records: 0,
  sources: 0,
  places_with_coordinates: 0,
  places_without_coordinates: 0,
};

const supportedCities = [];
const cityIndexes = {};
const cityRecord = {};

for (const [cityId, bucket] of [...cityBuckets.entries()].sort((a, b) =>
  a[0].localeCompare(b[0]),
)) {
  const index = buildSearchIndex(bucket.places);
  cityIndexes[cityId] = index;
  cityRecord[cityId] = bucket;

  for (const [name, payload] of [
    ["places", bucket.places],
    ["zones", bucket.zones],
    ["rules", bucket.rules],
    ["reality", bucket.reality],
    ["facilities", bucket.facilities],
    ["sources", bucket.sources],
    ["evidence", bucket.evidence],
    ["media", bucket.media],
    ["disputes", bucket.disputes],
    ["operator-statements", bucket.operatorStatements],
    ["search-index", index],
  ]) {
    const path = `cities/${cityId}/${name}.json`;
    const text = serialize(payload);
    files.set(path, text);
    manifestFiles.push({
      path,
      city_id: cityId,
      bytes: Buffer.byteLength(text),
      sha256: sha256(text),
    });
  }

  coverage.places += bucket.places.length;
  coverage.rules += bucket.rules.length;
  coverage.reality_records += bucket.reality.length;
  coverage.sources += bucket.sources.length;
  coverage.places_with_coordinates += bucket.places.filter((place) => place.location).length;
  coverage.places_without_coordinates += bucket.places.filter((place) => !place.location).length;

  supportedCities.push({
    city_id: cityId,
    display_name: bucket.display_name,
    place_count: bucket.places.length,
    rule_count: bucket.rules.length,
    reality_count: bucket.reality.length,
    updated_at: bucket.places.reduce(
      (latest, place) => (place.updated_at > latest ? place.updated_at : latest),
      "1970-01-01T00:00:00",
    ),
  });
}

const manifest = {
  schema_version: PUBLIC_SCHEMA_VERSION,
  dataset_version: datasetVersion,
  published_at: publishedAt,
  minimum_client_version: "0.3.0",
  publication_status: publicationStatus,
  source_commit: sourceCommit,
  supported_cities: supportedCities,
  coverage_statistics: coverage,
  files: manifestFiles,
  redirects: {},
  tombstones: [],
};

// Bundled media (url starts with "media/") is copied in and hashed like data.
const mediaSourceRoot = resolve(REPO, "datasets/fixtures");
for (const [cityId, bucket] of cityBuckets.entries()) {
  for (const media of bucket.media) {
    if (!media.url.startsWith("media/")) continue;
    const from = join(mediaSourceRoot, media.url);
    if (!existsSync(from))
      throw new Error(`bundled media file missing: ${media.url} (referenced by ${media.media_id})`);
    const raw = readFileSync(from);
    // Binary stays binary: hashing the utf8 re-encoding of a PNG never matches the
    // bytes the client assembles, and a re-encoded image is a corrupted image.
    files.set(media.url, raw);
    manifestFiles.push({
      path: media.url,
      city_id: cityId,
      bytes: raw.byteLength,
      sha256: createHash("sha256").update(raw).digest("hex"),
    });
  }
}

const cityIndexDocument = {
  schema_version: PUBLIC_SCHEMA_VERSION,
  dataset_version: datasetVersion,
  cities: supportedCities,
};
const indexText = serialize(cityIndexDocument);
files.set("cities/index.json", indexText);
manifestFiles.push({
  path: "cities/index.json",
  city_id: "",
  bytes: Buffer.byteLength(indexText),
  sha256: sha256(indexText),
});

// Fail closed BEFORE anything is written to disk.
const validation = assertValidBundle(manifest, cityRecord, cityIndexes);

files.set("manifest.json", serialize(manifest));
rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
for (const [path, text] of files) {
  const target = join(outDir, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, text, typeof text === "string" ? "utf8" : undefined);
}

report.coverage = coverage;
report.manifest_files = manifestFiles.length;
report.validation_warnings = validation.warnings;
writeFileSync(join(outDir, "build-report.json"), serialize(report), "utf8");
console.log(
  JSON.stringify(
    { ok: true, out: outDir, coverage, warnings: validation.warnings.length },
    null,
    2,
  ),
);

/** Cities a person would recognise; the slug is only a fallback. Declared as a
 * function so it hoists above the first newCity() call. */
function cityDisplayName(cityId) {
  const names = { demo: "演示城市（虚构）", shenzhen: "深圳" };
  return names[cityId] ?? cityId;
}

function newCity(cityId) {
  return {
    city_id: cityId,
    display_name: cityDisplayName(cityId),
    places: [],
    zones: [],
    rules: [],
    reality: [],
    facilities: [],
    sources: [],
    evidence: [],
    media: [],
    disputes: [],
    operatorStatements: [],
  };
}

/** Projection whitelist. Adding a field here is a publication decision. */
function projectPlace(place) {
  return {
    place_id: place.place_id,
    display_name: place.display_name,
    aliases: place.aliases ?? [],
    pinyin: place.pinyin ?? [],
    brand_id: place.brand_id ?? null,
    brand_name: place.brand_name ?? null,
    city_id: place.city_id,
    administrative_area_id: place.administrative_area_id ?? null,
    administrative_area_name: place.administrative_area_name ?? null,
    category: place.category,
    address: place.address ?? null,
    opening_hours: place.opening_hours ?? null,
    location: place.location ?? null,
    coordinate_source: place.location ? (place.coordinate_source ?? null) : null,
    lifecycle_status: place.lifecycle_status ?? "open",
    updated_at: place.updated_at,
  };
}

function projectZone(zone) {
  return {
    zone_id: zone.zone_id,
    place_id: zone.place_id,
    display_name: zone.display_name,
    zone_type: zone.zone_type ?? "area",
    notes: zone.notes ?? null,
  };
}

function projectRule(rule, status) {
  const out = {
    id: rule.id,
    animal_scope: rule.animal_scope,
    action: rule.action,
    effect: rule.effect,
    status: rule.status ?? "current",
    place_id: rule.place_id,
    zone_id: rule.zone_id ?? null,
    conditions: (rule.conditions ?? []).map((condition) => ({
      condition_type: condition.condition_type,
      ...(condition.value_flag != null ? { value_flag: condition.value_flag } : {}),
      ...(condition.value_numeric != null ? { value_numeric: condition.value_numeric } : {}),
      ...(condition.value_text != null ? { value_text: condition.value_text } : {}),
      ...(condition.value_json != null ? { value_json: condition.value_json } : {}),
    })),
    source_id: rule.source_id,
    effective_from: rule.effective_from ?? null,
    effective_to: rule.effective_to ?? null,
    supersedes_rule_id: rule.supersedes_rule_id ?? null,
    rule_layer: rule.rule_layer ?? null,
    mandatory_level: rule.mandatory_level ?? null,
    normative_effect: rule.normative_effect ?? null,
    operator_obligations: rule.operator_obligations ?? null,
    holder_scope: rule.holder_scope ?? null,
    source_scope_exact: rule.source_scope_exact ?? null,
    subject_scope_normalized: rule.subject_scope_normalized ?? null,
    normalization_type: rule.normalization_type ?? null,
    last_verified_at: rule.last_verified_at ?? null,
    publication_status: status,
  };
  return out;
}

function projectReality(reality, publishedAtIso) {
  const reference = reality.observed_at;
  const ageDays = Math.floor((Date.parse(publishedAtIso) - Date.parse(reference)) / 86400000);
  const freshness = ageDays <= FRESH_DAYS ? "fresh" : ageDays <= AGING_DAYS ? "aging" : "stale";
  return {
    reality_id: reality.reality_id,
    place_id: reality.place_id,
    zone_id: reality.zone_id ?? null,
    fact_type: reality.fact_type,
    observed_at: reality.observed_at,
    submitted_at: reality.submitted_at,
    verified_at: reality.verified_at ?? null,
    source_id: reality.source_id ?? null,
    contradicts_rule_id: reality.contradicts_rule_id ?? null,
    publishable: true,
    freshness,
    summary: reality.summary ?? "",
  };
}

function projectFacility(facility) {
  return {
    facility_id: facility.facility_id,
    place_id: facility.place_id,
    zone_id: facility.zone_id ?? null,
    facility_type: facility.facility_type,
    purpose: facility.purpose,
    notes: facility.notes ?? null,
  };
}

function projectSource(source) {
  return {
    source_id: source.source_id,
    source_type: source.source_type,
    title: source.title,
    url: source.url ?? null,
    issuer: source.issuer ?? null,
    directness: source.directness ?? null,
    scope: source.scope ?? null,
    issued_at: source.issued_at ?? null,
    retrieved_at: source.retrieved_at,
    rights: source.rights ?? null,
    issuer_verification: source.issuer_verification ?? null,
    evidence_strength: source.evidence_strength ?? null,
  };
}

/** Publication whitelist for imagery: rights + source + a named review, or nothing. */
function projectOperatorStatement(statement) {
  return {
    statement_id: statement.statement_id,
    place_id: statement.place_id,
    claimant: statement.claimant,
    role: statement.role ?? "管理方",
    statement: statement.statement,
    filed_at: statement.filed_at,
    decided_by: statement.decided_by,
    decided_at: statement.decided_at,
  };
}

function projectDispute(dispute) {
  return {
    dispute_id: dispute.dispute_id,
    place_id: dispute.place_id,
    subject_type: dispute.subject_type,
    subject_id: dispute.subject_id,
    reason_code: dispute.reason_code,
    statement: dispute.statement,
    filed_by: dispute.filed_by,
    filed_at: dispute.filed_at,
    status: dispute.status,
    resolution_note: dispute.resolution_note ?? null,
  };
}

function projectMedia(media) {
  return {
    media_id: media.media_id,
    place_id: media.place_id,
    role: media.role,
    target_type: media.target_type,
    target_id: media.target_id,
    url: media.url,
    media_type: media.media_type ?? "image",
    poster_url: media.poster_url ?? null,
    captured_at: media.captured_at ?? null,
    rights: media.rights,
    license: media.license ?? null,
    license_url: media.license_url ?? null,
    attribution: media.attribution ?? null,
    caption: media.caption,
    source_id: media.source_id,
    reviewer: media.reviewer,
    reviewed_at: media.reviewed_at,
  };
}

function projectEvidence(evidence) {
  return {
    evidence_id: evidence.evidence_id,
    source_id: evidence.source_id,
    rule_id: evidence.rule_id ?? null,
    reality_id: evidence.reality_id ?? null,
    excerpt: evidence.excerpt ?? null,
    captured_at: evidence.captured_at,
  };
}

function serialize(value) {
  return JSON.stringify(value, null, 2) + "\n";
}

function sha256(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}
