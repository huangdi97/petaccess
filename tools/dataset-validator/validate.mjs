#!/usr/bin/env node
/**
 * Validate an existing public-data bundle: schema, references, forbidden private
 * fields, and every manifest SHA-256 recomputed from the bytes on disk.
 *
 * Exit code 1 on any error. Hash mismatches are errors, not warnings — a bundle
 * that does not match its manifest must not be served.
 */
import { createHash } from "node:crypto";
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { validateBundle } from "../../packages/static-data/src/validate.ts";

const REPO = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
const index = process.argv.indexOf("--bundle");
const bundleDir = resolve(REPO, index === -1 ? "datasets/public-data" : process.argv[index + 1]);

if (!existsSync(join(bundleDir, "manifest.json"))) {
  console.error(`FAIL: no manifest.json in ${bundleDir}`);
  process.exit(1);
}

const manifest = JSON.parse(readFileSync(join(bundleDir, "manifest.json"), "utf8"));
const errors = [];
const cities = {};
const indexes = {};

for (const file of manifest.files) {
  const target = join(bundleDir, file.path);
  if (!existsSync(target)) {
    errors.push({ path: file.path, message: "file declared in manifest is missing" });
    continue;
  }
  const raw = readFileSync(target);
  const digest = createHash("sha256").update(raw).digest("hex");
  if (digest !== file.sha256) {
    errors.push({
      path: file.path,
      message: `sha256 mismatch (manifest ${file.sha256.slice(0, 12)}…, disk ${digest.slice(0, 12)}…)`,
    });
  }
  if (raw.byteLength !== file.bytes) {
    errors.push({ path: file.path, message: "byte length mismatch" });
  }
}

for (const city of manifest.supported_cities) {
  const read = (name) =>
    JSON.parse(readFileSync(join(bundleDir, "cities", city.city_id, `${name}.json`), "utf8"));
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
for (const error of [...report.errors, ...errors])
  console.error(`ERROR ${error.path}: ${error.message}`);
for (const warning of report.warnings) console.warn(`WARN  ${warning.path}: ${warning.message}`);

const total = report.errors.length + errors.length;
console.log(
  JSON.stringify(
    {
      ok: total === 0,
      bundle: bundleDir,
      dataset_version: manifest.dataset_version,
      publication_status: manifest.publication_status,
      errors: total,
      warnings: report.warnings.length,
      stats: report.stats,
    },
    null,
    2,
  ),
);
process.exit(total === 0 ? 0 : 1);
