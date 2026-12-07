/**
 * Static data gate: the published bundle must validate, tampering must be caught,
 * and search must never turn "no record here" into a rule statement.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

import { validateBundle, scanForbiddenKeys } from "../../packages/static-data/src/validate.ts";
import {
  buildSearchIndex,
  searchPlaces,
  normalizeText,
} from "../../packages/static-data/src/search.ts";

const here = dirname(fileURLToPath(import.meta.url));
const bundleDir = join(here, "../../datasets/public-data");

function readBundle() {
  const manifest = JSON.parse(readFileSync(join(bundleDir, "manifest.json"), "utf8"));
  const cities = {};
  const indexes = {};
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
      media: read("media"),
    };
    indexes[city.city_id] = read("search-index");
  }
  return { manifest, cities, indexes };
}

test("the shipped bundle validates with zero errors", () => {
  const { manifest, cities, indexes } = readBundle();
  const report = validateBundle(manifest, cities, indexes);
  assert.deepEqual(report.errors, []);
  assert.ok(report.stats.places > 0, "bundle must contain places");
});

test("a fixture bundle is flagged, never silently accepted as reviewed", () => {
  const { manifest, cities, indexes } = readBundle();
  assert.equal(manifest.publication_status, "development_fixture");
  const report = validateBundle(manifest, cities, indexes);
  assert.ok(report.warnings.some((w) => /DEVELOPMENT FIXTURE/.test(w.message)));
});

test("unsigned / held / rejected candidates never reach the bundle", () => {
  const { manifest } = readBundle();
  const report = JSON.parse(readFileSync(join(bundleDir, "build-report.json"), "utf8"));
  assert.ok(report.rules_dropped_unsigned_or_rejected.length > 0);
  for (const dropped of report.rules_dropped_unsigned_or_rejected) {
    assert.ok(["HOLD", "REJECTED", "MISSING"].includes(dropped.decision));
  }
  assert.equal(
    report.rules_published + report.rules_dropped_unsigned_or_rejected.length,
    report.rules_total,
  );
  assert.ok(manifest.files.length > 0);
});

test("a private field smuggled into a public bundle is rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.places[0].owner_email = "someone@example.invalid";
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /forbidden private field/.test(e.message)));
});

test("a rule without a source is rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.rules[0].source_id = null;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /must cite a source_id/.test(e.message)));
});

test("a rule citing an unknown source is rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.rules[0].source_id = "00000000-0000-4000-8000-000000000000";
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /unknown source/.test(e.message)));
});

test("an `allowed` rule that carries obligations is rejected", () => {
  // Otherwise it would publish as an unconditional yes: the engine only evaluates
  // conditions on `conditional` rules.
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const rule = tampered.demo.rules.find((entry) => entry.effect === "conditional");
  assert.ok(rule, "the fixture must contain a conditional rule");
  rule.effect = "allowed";
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /carries obligation conditions/.test(e.message)));
});

test("media without a role is rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  delete tampered.demo.media[0].role;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /media role must be one of/.test(e.message)));
});

test("evidence may not be attached to the place as a whole", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const evidence = tampered.demo.media.find((item) => item.role === "evidence");
  evidence.target_type = "place";
  evidence.target_id = evidence.place_id;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(
    /evidence must target the rule or observation/.test(
      report.errors.map((e) => e.message).join(" "),
    ),
  );
});

test("evidence must point at a rule or observation that exists", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const evidence = tampered.demo.media.find((item) => item.role === "evidence");
  evidence.target_type = "rule";
  evidence.target_id = "99999999-9999-4999-8999-999999999999";
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /media targets unknown rule/.test(e.message)));
});

test("a place may carry only one cover", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const cover = tampered.demo.media.find((item) => item.role === "cover");
  tampered.demo.media.push({ ...cover, media_id: "88888888-8888-4888-8888-888888888889" });
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /already has cover/.test(e.message)));
});

test("a video without a poster is rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const evidence = tampered.demo.media.find((item) => item.role === "evidence");
  evidence.media_type = "video";
  evidence.poster_url = null;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /poster_url/.test(e.message)));
});

test("a cover may not name a rule as its target", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const cover = tampered.demo.media.find((item) => item.role === "cover");
  const rule = tampered.demo.rules[0];
  cover.target_type = "rule";
  cover.target_id = rule.id;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /cover belongs to the place itself/.test(e.message)));
});

test("an openly licensed photo must publish its credit and licence", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const cover = tampered.demo.media.find((item) => item.role === "cover");
  cover.rights = "open_license";
  cover.attribution = null;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /attribution the licence requires/.test(e.message)));
});

test("an openly licensed photo must link its licence terms", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const cover = tampered.demo.media.find((item) => item.role === "cover");
  cover.rights = "open_license";
  cover.license = "CC BY 4.0";
  cover.license_url = null;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /link the licence terms/.test(e.message)));
});
test("media without a rights grant is rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.media[0].rights = "borrowed_from_somewhere";
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /media rights must be one of/.test(e.message)));
});

test("third-party platform imagery is refused outright", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.media[0].url = "https://img.meituan.net/example.jpg";
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /third-party platform imagery/.test(e.message)));
});

test("media must name its reviewer", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.media[0].reviewer = "";
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /must name its reviewer/.test(e.message)));
});

test("duplicate place ids are rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.places.push({ ...tampered.demo.places[0] });
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /duplicate place_id/.test(e.message)));
});

test("a coordinate without a coordinate_source is rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.places[0].coordinate_source = null;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /coordinate_source is required/.test(e.message)));
});

test("out-of-range coordinates are rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.places[0].location = { lat: 991.2, lng: 121.4 };
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /lat out of range/.test(e.message)));
});

test("an undated reality record is rejected", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  tampered.demo.reality[0].observed_at = null;
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /observed_at is required/.test(e.message)));
});

test("search ranks exact name above alias above partial", () => {
  const { cities, indexes } = readBundle();
  const places = cities.demo.places;
  const byName = searchPlaces({ index: indexes.demo, places, text: "示例滨江公园（虚构）" });
  assert.equal(byName.hits[0].matched_on, "name");
  const byAlias = searchPlaces({ index: indexes.demo, places, text: "演示公园" });
  assert.equal(byAlias.hits[0].matched_on, "alias");
  const partial = searchPlaces({ index: indexes.demo, places, text: "广场" });
  assert.equal(partial.reason, "ok");
});

test("no match is reported as no_match, never as no restriction", () => {
  const { cities, indexes } = readBundle();
  const result = searchPlaces({
    index: indexes.demo,
    places: cities.demo.places,
    text: "完全不存在的场所名",
  });
  assert.equal(result.reason, "no_match");
  assert.equal(result.hits.length, 0);
});

test("an empty query lists the city instead of failing", () => {
  const { cities, indexes } = readBundle();
  const result = searchPlaces({ index: indexes.demo, places: cities.demo.places, text: "" });
  assert.equal(result.reason, "ok");
  assert.equal(result.hits.length, cities.demo.places.length);
});

test("distance is only attached to places with a real coordinate", () => {
  const { cities, indexes } = readBundle();
  const result = searchPlaces({
    index: indexes.demo,
    places: cities.demo.places,
    text: "示例",
    near: { lat: 31.23, lng: 121.47 },
  });
  const withCoord = cities.demo.places.find((place) => place.location);
  const withoutCoord = cities.demo.places.find((place) => !place.location);
  const hitOf = (id) => result.hits.find((hit) => hit.place_id === id);
  assert.ok(hitOf(withCoord.place_id).distance_m != null);
  assert.equal(hitOf(withoutCoord.place_id).distance_m, null);
});

test("search index covers every place in the bundle", () => {
  const { cities, indexes } = readBundle();
  for (const [cityId, city] of Object.entries(cities)) {
    const indexed = new Set(indexes[cityId].entries.map((entry) => entry.place_id));
    for (const place of city.places)
      assert.ok(indexed.has(place.place_id), `${place.place_id} not indexed`);
  }
});

test("normalizeText is stable for full-width and punctuation variants", () => {
  assert.equal(normalizeText("示例　滨江公园（虚构）"), normalizeText("示例滨江公园(虚构)"));
});

test("forbidden-key scan is recursive", () => {
  const found = scanForbiddenKeys({ a: [{ b: { user_id: "x" } }] });
  assert.equal(found.length, 1);
  assert.match(found[0].path, /a\[0\]\.b\.user_id/);
});

test("the search index is a deterministic function of the places", () => {
  const { cities } = readBundle();
  assert.equal(
    JSON.stringify(buildSearchIndex(cities.demo.places)),
    JSON.stringify(buildSearchIndex(structuredClone(cities.demo.places))),
  );
});

test("a replacement rule must point at a rule that exists", () => {
  const { manifest, cities, indexes } = readBundle();
  const tampered = structuredClone(cities);
  const rule = tampered.demo.rules.find((entry) => entry.supersedes_rule_id);
  rule.supersedes_rule_id = "99999999-9999-4999-8999-999999999999";
  const report = validateBundle(manifest, tampered, indexes);
  assert.ok(report.errors.some((e) => /supersedes unknown rule/.test(e.message)));
});
