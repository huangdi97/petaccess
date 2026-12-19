/**
 * Mini Program core gate: the same code the pages call, executed with a fake wx
 * storage and the real bundled dataset. No DevTools required — but this proves
 * the core journeys, not the WXML rendering (that is recorded separately as
 * NOT_VERIFIED where no DevTools/device was available).
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const REPO = join(here, "../..");
const DATASET = join(REPO, "datasets/public-data");

function installFakeWx() {
  const store = new Map();
  globalThis.wx = {
    getStorageSync(key) {
      return store.has(key) ? store.get(key) : "";
    },
    setStorageSync(key, value) {
      store.set(key, value);
    },
    removeStorageSync(key) {
      store.delete(key);
    },
    getStorageInfoSync() {
      return { keys: [...store.keys()] };
    },
  };
  return store;
}

function loadDataset() {
  const manifest = JSON.parse(readFileSync(join(DATASET, "manifest.json"), "utf8"));
  const cities = {};
  for (const city of manifest.supported_cities) {
    const read = (name) =>
      JSON.parse(readFileSync(join(DATASET, "cities", city.city_id, `${name}.json`), "utf8"));
    cities[city.city_id] = {
      city_id: city.city_id,
      places: read("places"),
      zones: read("zones"),
      rules: read("rules"),
      reality: read("reality"),
      facilities: read("facilities"),
      sources: read("sources"),
      evidence: read("evidence"),
      search_index: read("search-index"),
    };
  }
  return { manifest, cities };
}

const store = installFakeWx();
const core = await import("../../apps/client-wechat/src/core/index.ts");
const dataset = loadDataset();

await core.boot(dataset);

test("boot loads the bundled dataset with no network", () => {
  const state = core.getState();
  assert.equal(state.error, null);
  assert.equal(state.ready, true);
  assert.equal(state.manifest.dataset_version, dataset.manifest.dataset_version);
  assert.ok(state.cities.length >= 1);
});

test("discovery lists the city's places", () => {
  const state = core.getState();
  assert.ok(state.places.length >= 2);
  assert.equal(state.searchReason, "ok");
});

test("searching by alias finds the place", async () => {
  const alias = state_place_alias();
  await core.search(alias);
  const state = core.getState();
  assert.ok(state.places.length >= 1, `alias ${alias} should match`);
  assert.equal(state.places[0].place_id, state_bundle_place_id());
});

test("searching for something absent reports no_match, not 'no restriction'", async () => {
  await core.search("完全不存在的场所名称");
  assert.equal(core.getState().searchReason, "no_match");
  await core.search("");
});

test("opening a place produces a rule summary and no verdict without an animal", async () => {
  await core.openPlace(state_bundle_place_id());
  const state = core.getState();
  assert.ok(state.bundle);
  assert.ok(state.ruleSummary.current > 0);
  assert.equal(state.answer, null, "browsing must not invent an individual verdict");
});

test("a local pet produces a deterministic ClientAccessAnswer", async () => {
  const pet = await core.savePet({
    name: "测试犬",
    species: "dog",
    weight_kg: 8,
    shoulder_height_cm: 32,
  });
  await core.setActivePet(pet.id);
  const state = core.getState();
  assert.ok(state.answer, "an answer is expected once an animal context exists");
  assert.ok(
    ["allowed", "conditional", "prohibited", "unknown"].includes(
      state.answer.normative_result.effect,
    ),
  );
  assert.equal(state.answer.evaluation_version, "access-answer/1-client");
  // This fixture's place-level entry rules are zone-scoped, so a whole-place query
  // is UNKNOWN rather than flattened from a zone rule — the behaviour we want.
  assert.equal(
    state.answer.scope_summary.scope_level === "zone" ||
      state.answer.normative_result.effect === "unknown",
    true,
  );
  assert.ok(state.answer.explanation_items.length >= 5, "the answer must be explainable");
});

test("the same query in the same context yields the same answer", () => {
  const first = JSON.stringify(core.getState().answer.normative_result);
  core.recomputeAnswer();
  assert.equal(JSON.stringify(core.getState().answer.normative_result), first);
});

test("zone-scoped rules only apply when that zone is selected", async () => {
  const bundle = core.getState().bundle;
  const zoneRule = bundle.rules.find((rule) => rule.zone_id);
  if (!zoneRule) return; // fixture has no zone rule: the case is covered in domain parity
  core.setZone(zoneRule.zone_id);
  const scoped = core.getState().answer;
  assert.ok(scoped);
  assert.equal(scoped.scope_summary.zone_requested, true);
  assert.equal(scoped.scope_summary.zone?.id, zoneRule.zone_id);
  core.setZone(null);
  const unscoped = core.getState().answer;
  assert.ok(unscoped);
  assert.equal(unscoped.scope_summary.zone_requested, false);
});

test("pet profiles persist in wx storage across a new repository instance", async () => {
  const fresh = (await import("../../packages/storage-adapters/src/index.ts"))
    .LocalPersonalRepository;
  const { WechatStorage } = await import("../../packages/storage-adapters/src/index.ts");
  const repository = new fresh(new WechatStorage(globalThis.wx));
  await repository.migrate();
  const pets = await repository.listPets();
  assert.ok(pets.some((pet) => pet.name === "测试犬"));
});

test("a private observation stays local and never enters the public bundle", async () => {
  const placeId = state_bundle_place_id();
  await core.addObservation({
    placeId,
    factType: "observed_animal_present",
    observedAt: "2026-11-02",
    note: "测试观察",
  });
  assert.ok(core.getState().observations.length >= 1);

  const collect = (dir) =>
    readdirSync(dir).flatMap((entry) => {
      const full = join(dir, entry);
      return statSync(full).isDirectory() ? collect(full) : [full];
    });
  const haystack = collect(DATASET)
    .filter((file) => file.endsWith(".json"))
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  assert.ok(!haystack.includes("测试观察"), "private observation leaked into the public dataset");
});

test("contribution export is whitelisted, marked EXPORTED, and not delivered", async () => {
  const draft = await core.addDraft({
    kind: "animal_observation",
    placeId: state_bundle_place_id(),
    fields: { note: "测试草稿" },
    sourceUrl: null,
    observedAt: "2026-11-02",
  });
  await assert.rejects(core.exportContributionDocument(draft.id), /terms/);
  const terms = { version: "2026-12-07", accepted_at: "2026-12-15T04:00:00Z" };
  const document = await core.exportContributionDocument(draft.id, terms);
  assert.deepEqual(JSON.parse(document).terms, terms);
  const parsed = JSON.parse(document);
  assert.equal(parsed.delivery_status, "EXPORTED_BY_USER");
  assert.equal(parsed.not_delivered, true);
  assert.ok(
    !/测试犬|weight_kg|shoulder_height|preference/.test(document),
    "pet data leaked into a contribution",
  );
  assert.equal(core.getState().drafts[0].state, "EXPORTED");
});

test("an unknown place id yields a not-in-dataset state instead of a crash", async () => {
  await core.openPlace("00000000-0000-4000-8000-000000000000");
  assert.equal(core.getState().bundleError, "not_in_dataset");
  assert.equal(core.getState().bundle, null);
});

test("the fixture bundle announces itself", () => {
  assert.equal(core.getState().fixture, true);
  assert.ok(core.getState().banner && core.getState().banner.length > 0);
});

test("the compiled bundle contains no network or login API", () => {
  const bundle = readFileSync(join(REPO, "apps/client-wechat/miniprogram/shared/core.js"), "utf8");
  // Only the two public directory citations can appear as data in a draft.
  const code = bundle
    .replaceAll("https://www.szns.gov.cn/ztzl/slh/jryw/content/post_11957483.html", "")
    .replaceAll("https://wtl.sz.gov.cn/gkmlpt/content/10/10447/post_10447718.html", "");
  for (const forbidden of [
    "wx.request",
    "wx.uploadFile",
    "wx.downloadFile",
    "wx.connectSocket",
    "wx.login",
    "getUserProfile",
    "https://",
    "/api/v1",
  ]) {
    assert.ok(!code.includes(forbidden), `compiled core must not reference ${forbidden}`);
  }
});

function state_bundle_place_id() {
  return dataset.cities[dataset.manifest.supported_cities[0].city_id].places[0].place_id;
}

function state_place_alias() {
  const place = dataset.cities[dataset.manifest.supported_cities[0].city_id].places.find(
    (candidate) => (candidate.aliases || []).length > 0,
  );
  return place ? place.aliases[0] : place?.display_name;
}

void store;
