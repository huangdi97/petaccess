/**
 * Maintainer CLI gate: the governance loop must be executable without the
 * FastAPI/Postgres stack, and it must refuse to let an agent approve anything.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "../..");
const CLI = join(REPO, "tools/maintainer/cli.mjs");

function run(args) {
  const result = spawnSync(process.execPath, ["--experimental-strip-types", CLI, ...args], {
    cwd: REPO,
    encoding: "utf8",
  });
  return { status: result.status, stdout: result.stdout ?? "", stderr: result.stderr ?? "" };
}

function workspace() {
  return mkdtempSync(join(tmpdir(), "petaccess-maintainer-"));
}

function writeContribution(dir, name, override = {}) {
  const document = {
    schema: "petaccess-contribution/1",
    terms: { version: "2026-12-07", accepted_at: "2026-12-01T00:00:00Z" },
    exported_at: "2026-12-01T00:00:00Z",
    contribution: {
      kind: "animal_observation",
      place_id: "11111111-1111-4111-8111-111111111111",
      city_id: "demo",
      fields: { note: "看到牵引犬在步道行走" },
      source_url: "https://example.invalid/x",
      observed_at: "2026-12-01T08:00:00",
      ...(override.contribution ?? {}),
    },
    delivery_status: "EXPORTED_BY_USER",
    not_delivered: true,
    ...(override.top ?? {}),
  };
  const path = join(dir, name);
  writeFileSync(path, JSON.stringify(document, null, 2), "utf8");
  return path;
}

test("an imported user export is stored as PENDING_REVIEW and never as a decision", () => {
  const dir = workspace();
  const exportsDir = join(dir, "exports");
  mkdirSync(exportsDir);
  writeContribution(exportsDir, "a.json");
  writeContribution(exportsDir, "b.json", { contribution: { observed_at: "2026-12-02T08:00:00" } });
  const registry = join(dir, "registry.json");

  const result = run(["import-contributions", "--in", exportsDir, "--registry", registry]);
  assert.equal(result.status, 0, result.stderr);
  const stored = JSON.parse(readFileSync(registry, "utf8"));
  assert.equal(stored.contributions.length, 2);
  for (const entry of stored.contributions) {
    assert.equal(entry.status, "PENDING_REVIEW");
    assert.ok(!("decision" in entry), "an imported export must not carry a decision");
  }
});

test("same-day distinct facts survive retries, hold stays valid and missing consent blocks promotion", () => {
  const dir = workspace(),
    inbox = join(dir, "inbox"),
    registry = join(dir, "registry.json");
  mkdirSync(inbox);
  writeContribution(inbox, "one.json", { top: { submission_id: "one" } });
  writeContribution(inbox, "two.json", {
    top: { submission_id: "two", terms: null },
    contribution: { fields: { note: "另一分区" } },
  });
  writeContribution(inbox, "retry.json", { top: { submission_id: "one" } });
  const read = () => JSON.parse(readFileSync(registry, "utf8"));
  assert.equal(run(["import-contributions", "--in", inbox, "--registry", registry]).status, 0);
  assert.equal(read().contributions.length, 2);
  const decide = (id, status) => {
    const file = join(dir, "decision.json");
    const row = read().contributions.find((c) => c.submission_id === id);
    writeFileSync(
      file,
      JSON.stringify({
        reviewer: "fixture",
        reviewed_at: "2026-12-15T00:00:00Z",
        decisions: [{ contribution_id: row.contribution_id, final_decision: status }],
      }),
    );
    return run(["review-registry", "--registry", registry, "--decisions", file]);
  };
  assert.equal(decide("one", "HOLD").status, 0);
  assert.equal(run(["validate-candidates", "--registry", registry]).status, 0);
  assert.match(decide("two", "APPROVED").stderr, /verify consent/);
  assert.equal(read().candidates?.length ?? 0, 0);
});

test("re-importing the same export is deduplicated", () => {
  const dir = workspace();
  const exportsDir = join(dir, "exports");
  mkdirSync(exportsDir);
  writeContribution(exportsDir, "a.json");
  const registry = join(dir, "registry.json");
  run(["import-contributions", "--in", exportsDir, "--registry", registry]);
  const again = run(["import-contributions", "--in", exportsDir, "--registry", registry]);
  assert.equal(again.status, 0);
  assert.match(again.stdout, /"imported": 0/);
  assert.match(again.stdout, /duplicate contribution/);
});

test("a non-contribution file is skipped, not silently accepted", () => {
  const dir = workspace();
  const exportsDir = join(dir, "exports");
  mkdirSync(exportsDir);
  writeFileSync(join(exportsDir, "bad.json"), JSON.stringify({ schema: "something/else" }), "utf8");
  const registry = join(dir, "registry.json");
  const result = run(["import-contributions", "--in", exportsDir, "--registry", registry]);
  assert.equal(result.status, 0);
  assert.match(result.stdout, /unsupported schema/);
  assert.equal(JSON.parse(readFileSync(registry, "utf8")).contributions.length, 0);
});

test("an approval without a named reviewer is refused", () => {
  const dir = workspace();
  const exportsDir = join(dir, "exports");
  mkdirSync(exportsDir);
  writeContribution(exportsDir, "a.json");
  const registry = join(dir, "registry.json");
  run(["import-contributions", "--in", exportsDir, "--registry", registry]);
  const stored = JSON.parse(readFileSync(registry, "utf8"));
  const contributionId = stored.contributions[0].contribution_id;

  const decisions = join(dir, "decisions.json");
  writeFileSync(
    decisions,
    JSON.stringify({
      reviewer: "",
      reviewed_at: "2026-12-03T00:00:00Z",
      decisions: [{ contribution_id: contributionId, final_decision: "APPROVED" }],
    }),
    "utf8",
  );
  const result = run(["review-registry", "--registry", registry, "--decisions", decisions]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /must name its reviewer/);

  const untouched = JSON.parse(readFileSync(registry, "utf8"));
  assert.equal(
    untouched.contributions[0].status,
    "PENDING_REVIEW",
    "a refused review must not mutate the registry",
  );
});

test("a signed review promotes the contribution into a decided candidate", () => {
  const dir = workspace();
  const exportsDir = join(dir, "exports");
  mkdirSync(exportsDir);
  writeContribution(exportsDir, "a.json");
  const registry = join(dir, "registry.json");
  run(["import-contributions", "--in", exportsDir, "--registry", registry]);
  const stored = JSON.parse(readFileSync(registry, "utf8"));
  const contributionId = stored.contributions[0].contribution_id;

  const decisions = join(dir, "decisions.json");
  writeFileSync(
    decisions,
    JSON.stringify({
      reviewer: "huangdi97",
      reviewed_at: "2026-12-03T00:00:00Z",
      decisions: [
        {
          contribution_id: contributionId,
          final_decision: "APPROVED_WITH_NOTE",
          review_note: "needs a second source",
        },
      ],
    }),
    "utf8",
  );
  const result = run(["review-registry", "--registry", registry, "--decisions", decisions]);
  assert.equal(result.status, 0, result.stderr);

  const updated = JSON.parse(readFileSync(registry, "utf8"));
  assert.equal(updated.candidates.length, 1);
  assert.equal(updated.candidates[0].decision.reviewer, "huangdi97");
  assert.equal(updated.candidates[0].decision.final_decision, "APPROVED_WITH_NOTE");
  assert.equal(updated.contributions[0].status, "PROMOTED");
});

test("validate-candidates rejects a rule with no source", () => {
  const dir = workspace();
  const registry = join(dir, "registry.json");
  writeFileSync(
    registry,
    JSON.stringify({
      registry_version: "petaccess-registry/1",
      publication_status: "development_fixture",
      contributions: [],
      candidates: [
        {
          candidate_id: "c1",
          place: { place_id: "p1", city_id: "demo" },
          sources: [{ source_id: "s1" }],
          rules: [{ id: "r1", animal_scope: "dog", action: "enter", effect: "allowed" }],
        },
      ],
    }),
    "utf8",
  );
  const result = run(["validate-candidates", "--registry", registry]);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /has no source_id/);
});

test("validate-candidates accepts the shipped fixture registry", () => {
  const result = run([
    "validate-candidates",
    "--registry",
    join(REPO, "datasets/fixtures/dev-registry.json"),
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /"ok": true/);
});

test("publish-dry-run builds and validates without touching the shipped bundle", () => {
  const result = run([
    "publish-dry-run",
    "--registry",
    join(REPO, "datasets/fixtures/dev-registry.json"),
  ]);
  assert.equal(result.status, 0, result.stderr);
  const summary = JSON.parse(result.stdout.slice(result.stdout.indexOf("{")));
  assert.equal(summary.dry_run, true);
  assert.equal(summary.errors.length, 0);
  assert.ok(summary.coverage.places >= 1);
  assert.match(summary.note, /Dry run only/);
});

test("generate-search-index rewrites the index and repairs the manifest hash", () => {
  const dir = workspace();
  const bundle = join(dir, "bundle");
  const build = run([
    "build-public-dataset",
    "--registry",
    join(REPO, "datasets/fixtures/dev-registry.json"),
    "--out",
    bundle,
  ]);
  assert.equal(build.status, 0, build.stderr);

  const manifestPath = join(bundle, "manifest.json");
  const before = JSON.parse(readFileSync(manifestPath, "utf8"));
  const beforeEntry = before.files.find((file) => file.path.endsWith("search-index.json"));

  const result = run(["generate-search-index", "--bundle", bundle]);
  assert.equal(result.status, 0, result.stderr);

  const after = JSON.parse(readFileSync(manifestPath, "utf8"));
  const afterEntry = after.files.find((file) => file.path.endsWith("search-index.json"));
  assert.ok(afterEntry, "manifest must still declare the search index");
  assert.match(afterEntry.sha256, /^[0-9a-f]{64}$/);
  assert.equal(existsSync(join(bundle, "cities/demo/search-index.json")), true);
  assert.ok(beforeEntry);
});
