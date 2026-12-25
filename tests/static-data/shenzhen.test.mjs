/**
 * Shenzhen import gate.
 *
 * The demo bundle proves the schema works on invented islands; this suite proves
 * the second city is real data with provenance: every rule cites a published
 * source, that source exists in the pack's own S1..S30 register, "regulation" and
 * "what happened on the ground" stay separate records, and a park that forbids
 * pets still carries the observation that contradict it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const bundleDir = join(here, "../../datasets/public-data");
const registerPath = join(here, "../../datasets/registry/shenzhen-source-register.json");

const CITY = "shenzhen";

function readCity() {
  const manifest = JSON.parse(readFileSync(join(bundleDir, "manifest.json"), "utf8"));
  const read = (name) =>
    JSON.parse(readFileSync(join(bundleDir, "cities", CITY, `${name}.json`), "utf8"));
  return {
    manifest,
    cityIndex: JSON.parse(readFileSync(join(bundleDir, "cities/index.json"), "utf8")),
    register: JSON.parse(readFileSync(registerPath, "utf8")),
    places: read("places"),
    zones: read("zones"),
    rules: read("rules"),
    reality: read("reality"),
    facilities: read("facilities"),
    sources: read("sources"),
    evidence: read("evidence"),
    searchIndex: read("search-index"),
  };
}

const byName = (places, displayName) => {
  const place = places.find((entry) => entry.display_name === displayName);
  assert.ok(place, `place ${displayName} must exist in the shenzhen bundle`);
  return place;
};

test("shenzhen is a declared city with the expected place count", () => {
  const { manifest, cityIndex, places, rules, reality } = readCity();
  const summary = manifest.supported_cities.find((city) => city.city_id === CITY);
  assert.ok(summary, "manifest must declare the shenzhen city");
  assert.equal(summary.place_count, places.length);
  assert.equal(summary.rule_count, rules.length);
  assert.equal(summary.reality_count, reality.length);
  assert.equal(
    places.length,
    22,
    "the imported city ships 22 places (17 from the pack + 5 malls from OpenStreetMap)",
  );
  assert.ok(summary.place_count > 0);
  assert.ok(
    cityIndex.cities.some((city) => city.city_id === CITY),
    "cities/index.json must list shenzhen",
  );
  for (const place of places) assert.equal(place.city_id, CITY);
});

test("every shenzhen rule cites a source that exists in sources.json", () => {
  const { rules, sources } = readCity();
  const sourceIds = new Set(sources.map((source) => source.source_id));
  assert.ok(rules.length > 0);
  for (const rule of rules) {
    assert.ok(rule.source_id, `rule ${rule.id} has no source_id`);
    assert.ok(sourceIds.has(rule.source_id), `rule ${rule.id} cites unknown ${rule.source_id}`);
    assert.ok(
      ["allowed", "prohibited", "conditional"].includes(rule.effect),
      `rule ${rule.id} has an unexpected effect ${rule.effect}`,
    );
  }
});

test("every shenzhen source URL is http(s) and registered to S1..S30", () => {
  const { sources, register } = readCity();
  const registered = new Map(register.sources.map((entry) => [entry.source_id, entry]));
  assert.equal(register.sources.length, 30, "the register mirrors the pack's S1..S30 table");
  for (const source of sources) {
    // A source cited by more than one place is published once per place with a
    // place suffix, because the registry gate resolves sources per candidate
    // while the bundle gate forbids duplicate source_id in one city.
    if (/^sz-src-osm-nominatim(?:-[a-z0-9-]+)?$/.test(source.source_id)) {
      // OSM is an extra, openly licensed reference outside the S1..S30 pack.
      assert.equal(
        source.rights,
        "open_license",
        `${source.source_id} must carry its open licence`,
      );
      assert.match(source.url ?? "", /^https?:\/\//, `${source.source_id} needs a URL`);
      continue;
    }
    const match = /^sz-src-s(\d{1,2})(?:-[a-z0-9-]+)?$/.exec(source.source_id);
    assert.ok(match, `unexpected shenzhen source id ${source.source_id}`);
    const packRef = Number(match[1]);
    assert.ok(packRef >= 1 && packRef <= 30, `${source.source_id} is outside S1..S30`);
    const entry = registered.get(`sz-src-s${packRef}`);
    assert.ok(entry, `${source.source_id} is not in the source register`);
    assert.equal(entry.pack_ref, `S${packRef}`);
    assert.equal(entry.imported, true);
    if (source.url == null) {
      // Only the pack's own url-less row may publish a null url.
      assert.equal(entry.url, null, `${source.source_id} publishes a url-less source`);
    } else {
      assert.match(source.url, /^https?:\/\//, `${source.source_id} url must be http(s)`);
      assert.equal(source.url, entry.url, `${source.source_id} url drifted from the pack`);
    }
  }
});

test("深圳湾公园 carries a prohibited rule and separate observations, never merged", () => {
  const { places, rules, reality } = readCity();
  const bayPark = byName(places, "深圳湾公园");
  const prohibitions = rules.filter(
    (rule) => rule.place_id === bayPark.place_id && rule.effect === "prohibited",
  );
  assert.ok(prohibitions.length >= 1, "深圳湾公园 must publish a prohibited rule");

  const observations = reality.filter((entry) => entry.place_id === bayPark.place_id);
  assert.ok(observations.length >= 1, "深圳湾公园 must publish at least one observation");

  // Distinct records: no observation is stored as a rule and vice versa.
  const ruleIds = new Set(rules.map((rule) => rule.id));
  const realityIds = new Set(reality.map((entry) => entry.reality_id));
  for (const observation of observations) {
    assert.ok(!ruleIds.has(observation.reality_id), "an observation may not double as a rule");
    assert.ok(observation.observed_at, "observations must carry their own date");
    assert.ok(observation.source_id, "observations must cite a source");
  }
  for (const rule of prohibitions) {
    assert.ok(!realityIds.has(rule.id), "a rule may not double as an observation");
    // The rule is a norm; it must not smuggle an incident description into itself.
    assert.equal(rule.notes, undefined);
  }

  const violation = observations.find((entry) => entry.contradicts_rule_id != null);
  assert.ok(violation, "the drinking-fountain incident must be recorded as contradicting the ban");
  assert.ok(
    prohibitions.some((rule) => rule.id === violation.contradicts_rule_id),
    "the contradiction must point at one of 深圳湾公园's own prohibited rules",
  );
});

test("the official ban and the UGC guide disagree visibly, as two records", () => {
  const { places, rules, reality } = readCity();
  const bayPark = byName(places, "深圳湾公园");
  const prohibition = rules.find(
    (rule) => rule.place_id === bayPark.place_id && rule.effect === "prohibited",
  );
  const guide = reality.find(
    (entry) =>
      entry.place_id === bayPark.place_id &&
      entry.contradicts_rule_id === prohibition.id &&
      entry.fact_type === "ugc_guide_vs_official",
  );
  assert.ok(guide, "the UGC guide entry must contradict the official prohibition");
  assert.match(guide.summary, /遛狗胜地/);
  assert.match(guide.source_id, /s22$/);
});

test("at least one pet corner is allowed and at least one place is prohibited", () => {
  const { places, rules } = readCity();
  const allowed = rules.filter((rule) => rule.effect === "allowed");
  const prohibited = rules.filter((rule) => rule.effect === "prohibited");
  assert.ok(allowed.length >= 1, "a 宠物角 must publish an allowed rule");
  assert.ok(prohibited.length >= 1, "a restricted park must publish a prohibited rule");

  const allowedPlaceNames = allowed.map(
    (rule) => places.find((place) => place.place_id === rule.place_id).display_name,
  );
  assert.ok(
    allowedPlaceNames.includes("景田北六街宠物主题公园"),
    "the official pet theme park must publish an allowed rule",
  );
});

test("大雁山森林公园 is a prohibited main park with a separate allowed pet zone", () => {
  const { places, rules, zones } = readCity();
  const park = byName(places, "大雁山森林公园");
  const parkZones = zones.filter((zone) => zone.place_id === park.place_id);
  const petZone = parkZones.find((zone) => zone.zone_type === "pet_area");
  assert.ok(petZone, "the park must model its pet playground as its own zone");

  const parkRules = rules.filter((rule) => rule.place_id === park.place_id);
  const bodyBan = parkRules.find((rule) => rule.effect === "prohibited" && rule.zone_id == null);
  const zoneAllow = parkRules.find(
    (rule) => rule.effect === "allowed" && rule.zone_id === petZone.zone_id,
  );
  assert.ok(bodyBan, "the park body must be prohibited at place level");
  assert.ok(zoneAllow, "the pet playground must be allowed at zone level");
  assert.notEqual(bodyBan.id, zoneAllow.id);
});

test("animal_scope separates dog-only rules from all-pet rules", () => {
  const { rules } = readCity();
  const scopes = new Set(rules.map((rule) => rule.animal_scope));
  assert.ok(scopes.has("dog"), "the 养犬管理条例 rules are dog-only");
  assert.ok(scopes.has("ordinary_pet"), "park 入园须知 that says 宠物 must be all-pet");
  assert.ok(scopes.has("service_dog"), "the guide-dog exception needs its own scope");
  for (const rule of rules) {
    assert.ok(
      ["dog", "cat", "ordinary_pet", "service_dog", "other"].includes(rule.animal_scope),
      `rule ${rule.id} has an unknown animal_scope ${rule.animal_scope}`,
    );
  }
});

test("no shenzhen place publishes a coordinate it cannot source", () => {
  const { places, sources } = readCity();
  const sourceIds = new Set(sources.map((source) => source.source_id));
  let withCoordinate = 0;
  for (const place of places) {
    if (place.location == null) {
      assert.equal(place.coordinate_source, null, `${place.display_name} has a stray source`);
      continue;
    }
    withCoordinate += 1;
    assert.ok(place.coordinate_source, `${place.display_name} needs a coordinate_source`);
    assert.ok(
      sourceIds.has(place.coordinate_source),
      `${place.display_name} cites unknown coordinate source ${place.coordinate_source}`,
    );
  }
  // One coordinate comes from the pack, seven more were matched by exact name against
  // OpenStreetMap; both carry a coordinate_source. The rest publish null on purpose.
  assert.ok(withCoordinate >= 8, `expected at least 8 sourced coordinates, got ${withCoordinate}`);
  const fromOsm = places.filter((place) =>
    (place.coordinate_source ?? "").startsWith("sz-src-osm-nominatim"),
  );
  assert.ok(fromOsm.length >= 7, "OSM-matched coordinates must name their source");
});

test("shenzhen reality records are dated, sourced and publishable", () => {
  const { reality, places, sources } = readCity();
  const placeIds = new Set(places.map((place) => place.place_id));
  const sourceIds = new Set(sources.map((source) => source.source_id));
  for (const record of reality) {
    assert.ok(placeIds.has(record.place_id), `${record.reality_id} points at an unknown place`);
    assert.match(record.observed_at, /^\d{4}-\d{2}-\d{2}/, "no undated observations");
    assert.ok(record.source_id && sourceIds.has(record.source_id));
    assert.equal(record.publishable, true);
    assert.ok(record.summary.length > 0);
    assert.ok(["fresh", "aging", "stale"].includes(record.freshness));
  }
});

test("evidence sticks to a rule or an observation, and cites a published source", () => {
  const { evidence, rules, reality, sources } = readCity();
  const ruleIds = new Set(rules.map((rule) => rule.id));
  const realityIds = new Set(reality.map((record) => record.reality_id));
  const sourceIds = new Set(sources.map((source) => source.source_id));
  assert.ok(evidence.length > 0);
  for (const item of evidence) {
    assert.ok(sourceIds.has(item.source_id), `${item.evidence_id} cites an unknown source`);
    assert.ok(
      (item.rule_id != null && ruleIds.has(item.rule_id)) ||
        (item.reality_id != null && realityIds.has(item.reality_id)),
      `${item.evidence_id} must attach to a rule or an observation`,
    );
    assert.ok(item.excerpt, `${item.evidence_id} needs an excerpt`);
  }
});

test("the search index covers every shenzhen place", () => {
  const { places, searchIndex } = readCity();
  const indexed = new Set(searchIndex.entries.map((entry) => entry.place_id));
  for (const place of places) {
    assert.ok(indexed.has(place.place_id), `${place.display_name} is not indexed`);
  }
  assert.equal(searchIndex.index_version, "petaccess-search/1");
});

test("the published manifest hashes match the bytes on disk", () => {
  const { manifest } = readCity();
  for (const file of manifest.files) {
    const raw = readFileSync(join(bundleDir, file.path));
    assert.equal(raw.byteLength, file.bytes, `${file.path} byte length drifted`);
    assert.equal(
      createHash("sha256").update(raw).digest("hex"),
      file.sha256,
      `${file.path} sha256 drifted`,
    );
  }
});

test("the city is published as a development fixture, not as reviewed data", () => {
  const { manifest, rules } = readCity();
  assert.equal(manifest.publication_status, "development_fixture");
  for (const rule of rules) assert.equal(rule.publication_status, "development_fixture");
});
