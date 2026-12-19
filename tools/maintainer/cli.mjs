#!/usr/bin/env node
/**
 * Maintainer command-line workbench (MAINTAINER_LOCAL).
 *
 * The existing FastAPI + Admin stack stays the place where candidates live and
 * disputes are handled. This CLI is the *minimum* governance loop that does not
 * require that stack to be running: import what users exported, keep it
 * unreviewed, apply a named human decision, build, validate, dry-run.
 *
 * Two rules are enforced in code, not in prose:
 * - an imported contribution is NEVER a candidate and never publishable;
 * - only a decision carrying a reviewer name and timestamp can approve anything,
 *   so an agent cannot sign on a human's behalf.
 *
 * Usage: node --experimental-strip-types tools/maintainer/cli.mjs <command> [flags]
 */
import { createHash, randomUUID } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { buildSearchIndex } from "../../packages/static-data/src/search.ts";
import { validateBundle } from "../../packages/static-data/src/validate.ts";
import { reviewDecide, reviewQueue } from "./media-review.mjs";
import { decideClaim, decideDispute, importClaims, importDisputes } from "./dispute-intake.mjs";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const CONTRIBUTION_SCHEMA = "petaccess-contribution/1";
const REGISTRY_VERSION = "petaccess-registry/1";
const DECISIONS = new Set(["APPROVED", "APPROVED_WITH_NOTE", "HOLD", "REJECTED"]);

function flag(name, fallback = null) {
  const index = process.argv.indexOf(`--${name}`);
  return index === -1 ? fallback : (process.argv[index + 1] ?? fallback);
}

function fail(message) {
  console.error(`FAIL ${message}`);
  process.exit(1);
}

function readJson(path) {
  if (!existsSync(path)) fail(`no such file: ${path}`);
  try {
    return JSON.parse(readFileSync(path, "utf8"));
  } catch (error) {
    fail(`invalid JSON in ${path}: ${error.message}`);
  }
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n", "utf8");
}

function sha256File(path) {
  return createHash("sha256").update(readFileSync(path)).digest("hex");
}

function validTerms(terms) {
  return (
    terms?.version === "2026-12-07" &&
    isIso(terms.accepted_at) &&
    Number.isFinite(Date.parse(terms.accepted_at))
  );
}

function isIso(value) {
  return typeof value === "string" && /^\d{4}-\d{2}-\d{2}/.test(value);
}

// ---------------------------------------------------------------- commands

/** Import user-exported contribution files. They stay unreviewed. */
function importContributions() {
  const input = resolve(REPO, flag("in") ?? fail("--in <dir|file> is required"));
  const registryPath = resolve(REPO, flag("registry", "datasets/registry/contributions.json"));
  const registry = existsSync(registryPath)
    ? readJson(registryPath)
    : {
        registry_version: REGISTRY_VERSION,
        publication_status: "development_fixture",
        contributions: [],
        candidates: [],
      };

  const files = statSync(input).isDirectory()
    ? readdirSync(input)
        .filter((name) => name.endsWith(".json"))
        .map((name) => join(input, name))
    : [input];

  const existing = new Set((registry.contributions ?? []).map((entry) => entry.dedupe_key));
  const imported = [];
  const skipped = [];

  for (const file of files) {
    const document = readJson(file);
    if (document.schema !== CONTRIBUTION_SCHEMA) {
      skipped.push({ file, reason: `unsupported schema ${String(document.schema)}` });
      continue;
    }
    const contribution = document.contribution;
    if (!contribution || typeof contribution !== "object") {
      skipped.push({ file, reason: "no contribution section" });
      continue;
    }
    if (!contribution.place_id || !contribution.kind) {
      skipped.push({ file, reason: "missing place_id or kind" });
      continue;
    }
    const fingerprint = createHash("sha256").update(JSON.stringify(contribution)).digest("hex");
    const key = document.submission_id
      ? JSON.stringify([document.submission_id, document.revision ?? 1])
      : "legacy:" + fingerprint;
    const old = [...(registry.contributions ?? []), ...imported].find(
      (entry) => entry.dedupe_key === key,
    );
    if (old && old.fingerprint !== fingerprint) {
      skipped.push({ file, reason: "revision conflict" });
      continue;
    }
    if (existing.has(key)) {
      skipped.push({ file, reason: "duplicate contribution" });
      continue;
    }
    existing.add(key);
    imported.push({
      contribution_id: randomUUID(),
      dedupe_key: key,
      fingerprint,
      submission_id: document.submission_id ?? null,
      revision: document.revision ?? 1,
      terms: document.terms ?? null,
      needs_consent: !validTerms(document.terms),
      needs_files: !!contribution.attachments?.length,
      // Imported is imported: no decision field exists on purpose.
      status: "PENDING_REVIEW",
      imported_at: new Date().toISOString(),
      source_file: file.replace(REPO + "\\", "").replace(REPO + "/", ""),
      contribution,
    });
  }

  registry.contributions = [...(registry.contributions ?? []), ...imported];
  writeJson(registryPath, registry);
  console.log(
    JSON.stringify(
      { ok: true, registry: registryPath, imported: imported.length, skipped },
      null,
      2,
    ),
  );
}

/** Structural validation of a registry. No network, no DB, no trust in the file. */
function validateCandidates() {
  const registryPath = resolve(REPO, flag("registry") ?? fail("--registry <file> is required"));
  const registry = readJson(registryPath);
  const errors = [];
  const warnings = [];

  if (registry.registry_version !== REGISTRY_VERSION) {
    errors.push(`registry_version must be ${REGISTRY_VERSION}`);
  }
  for (const entry of registry.contributions ?? []) {
    if (!["PENDING_REVIEW", "HOLD", "PROMOTED", "REJECTED"].includes(entry.status)) {
      errors.push(`contribution ${entry.contribution_id}: invalid contribution status`);
    }
    if ("decision" in entry) {
      errors.push(
        `contribution ${entry.contribution_id}: an imported contribution must not carry a decision`,
      );
    }
    if (!isIso(entry.imported_at))
      errors.push(`contribution ${entry.contribution_id}: imported_at must be ISO`);
  }

  const candidateIds = new Set();
  for (const candidate of registry.candidates ?? []) {
    const at = `candidate ${candidate.candidate_id}`;
    if (!candidate.candidate_id) errors.push("candidate without candidate_id");
    if (candidateIds.has(candidate.candidate_id)) errors.push(`${at}: duplicate candidate_id`);
    candidateIds.add(candidate.candidate_id);
    if (!candidate.place || !candidate.place.place_id)
      errors.push(`${at}: place.place_id is required`);

    const decision = candidate.decision;
    if (decision) {
      if (!DECISIONS.has(decision.final_decision))
        errors.push(`${at}: unknown decision ${decision.final_decision}`);
      if (!decision.reviewer) errors.push(`${at}: a decision must name its reviewer`);
      if (!isIso(decision.reviewed_at)) errors.push(`${at}: a decision must carry reviewed_at`);
    } else {
      warnings.push(`${at}: no human decision yet — it will not be published`);
    }

    for (const rule of candidate.rules ?? []) {
      if (!rule.source_id) errors.push(`${at}: rule ${rule.id} has no source_id`);
      if (!rule.animal_scope || !rule.action || !rule.effect)
        errors.push(`${at}: rule ${rule.id} is missing scope/action/effect`);
      if (rule.decision && !DECISIONS.has(rule.decision.final_decision)) {
        errors.push(`${at}: rule ${rule.id} has an unknown decision`);
      }
      if (rule.decision && !rule.decision.reviewer)
        errors.push(`${at}: rule ${rule.id} decision must name its reviewer`);
    }
    const sourceIds = new Set((candidate.sources ?? []).map((source) => source.source_id));
    for (const rule of candidate.rules ?? []) {
      if (rule.source_id && !sourceIds.has(rule.source_id))
        errors.push(`${at}: rule ${rule.id} cites unknown source`);
    }
  }

  for (const warning of warnings) console.warn(`WARN  ${warning}`);
  for (const error of errors) console.error(`ERROR ${error}`);
  console.log(
    JSON.stringify(
      {
        ok: errors.length === 0,
        registry: registryPath,
        errors: errors.length,
        warnings: warnings.length,
      },
      null,
      2,
    ),
  );
  process.exit(errors.length === 0 ? 0 : 1);
}

/** Apply a human decision file. Refuses anonymous approval. */
function reviewRegistry() {
  const registryPath = resolve(REPO, flag("registry") ?? fail("--registry <file> is required"));
  const decisionsPath = resolve(REPO, flag("decisions") ?? fail("--decisions <file> is required"));
  const registry = readJson(registryPath);
  const packet = readJson(decisionsPath);

  if (!packet.reviewer || String(packet.reviewer).trim().length === 0) {
    fail("the decisions file must name its reviewer — an agent cannot sign on a human's behalf");
  }
  if (!isIso(packet.reviewed_at)) fail("the decisions file must carry reviewed_at");
  if (!Array.isArray(packet.decisions)) fail("the decisions file must contain a decisions array");

  const contributions = registry.contributions ?? [];
  const candidates = registry.candidates ?? [];
  const applied = [];
  const unknown = [];

  for (const decision of packet.decisions) {
    if (!DECISIONS.has(decision.final_decision)) {
      fail(
        `unknown final_decision ${decision.final_decision} for ${decision.candidate_id ?? decision.contribution_id}`,
      );
    }
    const contribution = contributions.find(
      (entry) => entry.contribution_id === (decision.contribution_id ?? decision.candidate_id),
    );
    if (contribution) {
      contribution.review_history ??= [];
      contribution.review_history.push({
        reviewer: packet.reviewer,
        at: packet.reviewed_at,
        decision: decision.final_decision,
        note: decision.review_note ?? null,
      });
      const prior = candidates.find((item) => item.promoted_from === contribution.contribution_id);
      if (["HOLD", "REJECTED"].includes(decision.final_decision)) {
        contribution.status = decision.final_decision;
        if (prior)
          prior.decision = {
            final_decision: decision.final_decision,
            reviewer: packet.reviewer,
            reviewed_at: packet.reviewed_at,
            review_note: decision.review_note ?? null,
          };
        applied.push({ from: contribution.contribution_id, decision: decision.final_decision });
        continue;
      }
      if (
        !validTerms(contribution.terms) ||
        contribution.needs_consent ||
        contribution.needs_files ||
        contribution.contribution.attachments?.length
      )
        fail("verify consent and attachments before promotion");
      if (prior) fail("review the existing candidate instead");
      // Promote: the contribution becomes a candidate fact, still without a
      // place/rule projection — that projection is written by the reviewer.
      const candidate = {
        candidate_id: randomUUID(),
        promoted_from: contribution.contribution_id,
        place: {
          place_id: contribution.contribution.place_id,
          city_id: contribution.contribution.city_id,
        },
        zones: [],
        rules: [],
        reality: [],
        facilities: [],
        sources: [],
        evidence: [],
        decision: {
          final_decision: decision.final_decision,
          reviewer: packet.reviewer,
          reviewed_at: packet.reviewed_at,
          review_note: decision.review_note ?? null,
        },
        contribution: contribution.contribution,
      };
      candidates.push(candidate);
      contribution.status = decision.final_decision === "REJECTED" ? "REJECTED" : "PROMOTED";
      applied.push({
        candidate_id: candidate.candidate_id,
        from: contribution.contribution_id,
        decision: decision.final_decision,
      });
      continue;
    }

    const candidate = candidates.find((entry) => entry.candidate_id === decision.candidate_id);
    if (!candidate) {
      unknown.push(decision.candidate_id ?? decision.contribution_id ?? "(missing id)");
      continue;
    }
    candidate.decision = {
      final_decision: decision.final_decision,
      reviewer: packet.reviewer,
      reviewed_at: packet.reviewed_at,
      review_note: decision.review_note ?? null,
    };
    for (const rule of candidate.rules ?? []) {
      // Rule-level decisions are carried only when the packet states them.
      const ruleDecision = (decision.rules ?? []).find((entry) => entry.rule_id === rule.id);
      if (ruleDecision) {
        rule.decision = {
          final_decision: ruleDecision.final_decision,
          reviewer: packet.reviewer,
          reviewed_at: packet.reviewed_at,
          review_note: ruleDecision.review_note ?? null,
        };
      }
    }
    applied.push({ candidate_id: candidate.candidate_id, decision: decision.final_decision });
  }

  registry.candidates = candidates;
  writeJson(registryPath, registry);
  console.log(
    JSON.stringify(
      {
        ok: true,
        registry: registryPath,
        applied: applied.length,
        unknown,
        reviewer: packet.reviewer,
      },
      null,
      2,
    ),
  );
  if (unknown.length > 0) process.exit(1);
}

/** Delegate to the single build implementation (no second projection code path). */
function runBuild({ registry, out, publicationStatus, dryRun }) {
  const args = [
    "--experimental-strip-types",
    join(REPO, "tools/dataset-builder/build.mjs"),
    "--registry",
    registry,
    "--out",
    out,
  ];
  if (publicationStatus) args.push("--publication-status", publicationStatus);
  const result = spawnSync(process.execPath, args, { cwd: REPO, encoding: "utf8" });
  // A dry run prints exactly one JSON document, so the caller can pipe it.
  if (!dryRun) process.stdout.write(result.stdout ?? "");
  if (result.stderr) process.stderr.write(result.stderr);
  if (result.status !== 0) {
    fail(
      `${dryRun ? "publish-dry-run" : "build-public-dataset"} failed (see builder output above)`,
    );
  }
  return result.stdout ?? "";
}

function buildPublicDataset() {
  const registry = resolve(REPO, flag("registry") ?? fail("--registry <file> is required"));
  const out = resolve(REPO, flag("out", "datasets/public-data"));
  runBuild({ registry, out, publicationStatus: flag("publication-status") });
  console.log(JSON.stringify({ ok: true, out }, null, 2));
}

function validatePublicDataset() {
  const bundle = resolve(REPO, flag("bundle", "datasets/public-data"));
  const result = spawnSync(
    process.execPath,
    [
      "--experimental-strip-types",
      join(REPO, "tools/dataset-validator/validate.mjs"),
      "--bundle",
      bundle,
    ],
    {
      cwd: REPO,
      encoding: "utf8",
    },
  );
  process.stdout.write(result.stdout ?? "");
  process.stderr.write(result.stderr ?? "");
  process.exit(result.status ?? 1);
}

/** Rebuild one city's search index in place and repair the manifest hashes. */
function generateSearchIndex() {
  const bundle = resolve(REPO, flag("bundle", "datasets/public-data"));
  const manifestPath = join(bundle, "manifest.json");
  const manifest = readJson(manifestPath);
  const cityId = flag("city");
  const rebuilt = [];

  for (const city of manifest.supported_cities) {
    if (cityId && city.city_id !== cityId) continue;
    const placesPath = join(bundle, "cities", city.city_id, "places.json");
    const indexPath = join(bundle, "cities", city.city_id, "search-index.json");
    const places = readJson(placesPath);
    const index = buildSearchIndex(places);
    writeJson(indexPath, index);

    const relative = `cities/${city.city_id}/search-index.json`;
    const entry = manifest.files.find((file) => file.path === relative);
    const stats = statSync(indexPath);
    const sha = sha256File(indexPath);
    if (entry) {
      entry.bytes = stats.size;
      entry.sha256 = sha;
    } else {
      manifest.files.push({
        path: relative,
        city_id: city.city_id,
        bytes: stats.size,
        sha256: sha,
      });
    }
    rebuilt.push({ city_id: city.city_id, entries: index.entries.length, sha256: sha });
  }

  writeJson(manifestPath, manifest);
  console.log(JSON.stringify({ ok: true, bundle, rebuilt }, null, 2));
}

/**
 * Full pipeline into a scratch directory that is never served or committed as
 * public data: build -> validate. Prints what would be published.
 */
function publishDryRun() {
  const registry = resolve(REPO, flag("registry") ?? fail("--registry <file> is required"));
  const out = resolve(REPO, flag("out", "artifacts/maintainer-dry-run/public-data"));
  const publicationStatus = flag("publication-status", "development_fixture");
  const buildOutput = runBuild({ registry, out, publicationStatus, dryRun: true });
  let builder = null;
  try {
    builder = JSON.parse(buildOutput.slice(buildOutput.indexOf("{")));
  } catch {
    builder = null;
  }

  const manifest = readJson(join(out, "manifest.json"));
  const cities = {};
  const indexes = {};
  for (const city of manifest.supported_cities) {
    const read = (name) => readJson(join(out, "cities", city.city_id, `${name}.json`));
    cities[city.city_id] = {
      places: read("places"),
      zones: read("zones"),
      rules: read("rules"),
      reality: read("reality"),
      facilities: read("facilities"),
      sources: read("sources"),
      evidence: read("evidence"),
    };
    indexes[city.city_id] = read("search-index");
  }
  const report = validateBundle(manifest, cities, indexes);
  const summary = {
    ok: report.errors.length === 0,
    dry_run: true,
    out,
    publication_status: manifest.publication_status,
    dataset_version: manifest.dataset_version,
    coverage: manifest.coverage_statistics,
    builder,
    errors: report.errors,
    warnings: report.warnings,
    note: "Dry run only. Nothing here is served, committed as public data, or delivered to a client until a human publishes it.",
  };
  console.log(JSON.stringify(summary, null, 2));
  process.exit(report.errors.length === 0 ? 0 : 1);
}

// ---------------------------------------------------------------- dispatch

const COMMANDS = {
  "import-contributions": importContributions,
  import_contributions: importContributions,
  "validate-candidates": validateCandidates,
  validate_candidates: validateCandidates,
  "review-registry": reviewRegistry,
  review_registry: reviewRegistry,
  "import-disputes": () =>
    console.log(
      JSON.stringify(
        importDisputes(
          resolve(REPO, flag("in") ?? fail("--in <file|dir> is required")),
          resolve(REPO, flag("registry", "datasets/registry/disputes.json")),
        ),
        null,
        2,
      ),
    ),
  import_disputes: () =>
    console.log(
      JSON.stringify(
        importDisputes(
          resolve(REPO, flag("in") ?? fail("--in <file|dir> is required")),
          resolve(REPO, flag("registry", "datasets/registry/disputes.json")),
        ),
        null,
        2,
      ),
    ),
  "import-claims": () =>
    console.log(
      JSON.stringify(
        importClaims(
          resolve(REPO, flag("in") ?? fail("--in <file|dir> is required")),
          resolve(REPO, flag("registry", "datasets/registry/claims.json")),
        ),
        null,
        2,
      ),
    ),
  "decide-dispute": () =>
    console.log(
      decideDispute(resolve(REPO, "datasets/registry/dispute-decisions.json"), {
        disputeKey: flag("dispute") ?? fail("--dispute <dispute_id> is required"),
        decision: flag("decision") ?? fail("--decision upheld|withdrawn|rejected is required"),
        reviewer: flag("reviewer") ?? fail("--reviewer <name> is required"),
        at: flag("at") ?? fail("--at <ISO> is required"),
        note: flag("note"),
      }),
    ),
  "decide-claim": () =>
    console.log(
      decideClaim(resolve(REPO, "datasets/registry/claim-decisions.json"), {
        claimKey: flag("claim") ?? fail("--claim <claim_id> is required"),
        decision: flag("decision") ?? fail("--decision sustained|rejected is required"),
        reviewer: flag("reviewer") ?? fail("--reviewer <name> is required"),
        at: flag("at") ?? fail("--at <ISO> is required"),
        note: flag("note"),
      }),
    ),
  "review-queue": () => reviewQueue(),
  review_queue: () => reviewQueue(),
  "review-decide": () =>
    reviewDecide({
      subject: flag("subject"),
      decision: flag("decision"),
      reviewer: flag("reviewer"),
      at: flag("at"),
      note: flag("note"),
      checks: flag("checks", ""),
    }),
  review_decide: () =>
    reviewDecide({
      subject: flag("subject"),
      decision: flag("decision"),
      reviewer: flag("reviewer"),
      at: flag("at"),
      note: flag("note"),
      checks: flag("checks", ""),
    }),
  "build-public-dataset": buildPublicDataset,
  build_public_dataset: buildPublicDataset,
  "validate-public-dataset": validatePublicDataset,
  validate_public_dataset: validatePublicDataset,
  "generate-search-index": generateSearchIndex,
  generate_search_index: generateSearchIndex,
  "publish-dry-run": publishDryRun,
  publish_dry_run: publishDryRun,
};

const command = process.argv[2];
if (!command || command === "--help" || !COMMANDS[command]) {
  console.error(
    `usage: node --experimental-strip-types tools/maintainer/cli.mjs <command>\n\ncommands:\n  ${[...new Set(Object.keys(COMMANDS))].join("\n  ")}`,
  );
  process.exit(command && command !== "--help" ? 1 : 0);
}
COMMANDS[command]();
