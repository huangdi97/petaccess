import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import * as core from "../../apps/client-wechat/src/core/index.ts";
import { WechatStorage } from "../../packages/storage-adapters/src/index.ts";
function storage() {
  const cells = new Map();
  return new WechatStorage({
    getStorageSync: (k) => cells.get(k) || "",
    setStorageSync: (k, v) => cells.set(k, v),
    removeStorageSync: (k) => cells.delete(k),
    getStorageInfoSync: () => ({ keys: [...cells.keys()] }),
  });
}

const read = (path) => readFileSync(new URL("../../" + path, import.meta.url), "utf8");
const manifest = JSON.parse(read("datasets/public-data/manifest.json"));
const cities = {};
for (const { city_id } of manifest.supported_cities) {
  const city = { city_id };
  for (const name of [
    "places",
    "zones",
    "rules",
    "reality",
    "facilities",
    "sources",
    "evidence",
    "search-index",
    "media",
    "disputes",
    "operator-statements",
  ]) {
    city[name.replace("-", "_")] = JSON.parse(
      read("datasets/public-data/cities/" + city_id + "/" + name + ".json"),
    );
  }
  cities[city_id] = city;
}
const demo = cities.demo;
const cafe = demo.places.find((place) => place.category === "restaurant");
const code = (file) => read("apps/client-wechat/src/" + file + ".js");
const labels = {};
runInNewContext(code("app/page-helper"), { module: labels });
// Pages bind the offline state through app/network.js; load the real module so
// the harness exercises the same bindNetwork the mini program ships with.
const network = {};
runInNewContext(code("app/network"), { module: network });
function loadPage(page) {
  let instance;
  runInNewContext(code("pages/" + page + "/index"), {
    Page(value) {
      instance = value;
    },
    getApp: () => ({ globalData: { ready: Promise.resolve() } }),
    require: (name) =>
      name.includes("page-helper")
        ? labels.exports
        : name.includes("network")
          ? network.exports
          : core,
  });
  instance.setData = (value, callback) => {
    Object.assign(instance.data, value);
    if (callback) callback();
  };
  return instance;
}
const role = (role) => ({ currentTarget: { dataset: { role } } });

test("the page opens the selected ordinary-pet zone, with only its place's sources", async () => {
  await core.boot({ manifest, cities }, storage());
  const discovery = loadPage("discovery");
  await discovery.onShow();
  assert.ok(discovery.data.places.length > 0);
  assert.ok(discovery.data.places.every((place) => !place.first));
  await discovery.chooseMode(role("personal_coexistence_preference"));
  assert.equal(discovery.data.conclusion, "prohibited");
  const row = discovery.data.places.find((item) => item.id === cafe.place_id);
  assert.equal(row.first.status, "RESTRICTED");
  const page = loadPage("place");
  await page.onLoad({ place_id: row.id, zone_id: row.first.id });
  assert.equal(page.data.selected.id, row.first.id);
  assert.equal(page.data.selected.status, "RESTRICTED");
  const dining = page.data.dining.find((row) => row.id === page.data.selected.id);
  assert.equal(dining.enter, "RESTRICTED");
  assert.equal(dining.obstacle, true);
  assert.equal(dining.dine, "UNKNOWN");
  assert.equal(page.data.missing, false);
  const bundle = core.getState().bundle;
  assert.ok(bundle.media.length > 0);
  assert.ok(bundle.media.every((item) => item.place_id === row.id));
  assert.ok(
    bundle.evidence.every(
      (item) =>
        bundle.rules.some((r) => r.id === item.rule_id) ||
        bundle.reality.some((obs) => obs.reality_id === item.reality_id),
    ),
  );
  assert.ok(bundle.sources.length < demo.sources.length);
  page.onActionChange({ detail: { value: core.optionIndex(core.ACTION_LIST, "dine") } });
  assert.equal(page.data.selected.status, "UNKNOWN");
  assert.equal(core.getState().answerStatus, "UNKNOWN");
  assert.equal(page.data.sourceTitle, "");
  core.setAction("enter");
  await discovery.chooseMode(role("with_animal"));
  assert.equal(discovery.data.conclusion, "all");
  core.setQueryAnimal("service_dog");
  const serviceRows = await core.discoveryRows();
  assert.ok(
    serviceRows
      .find((item) => item.id === row.id)
      .answers.every((answer) => answer.status === "UNKNOWN"),
  );
  assert.ok(serviceRows.some((item) => item.answers.some((answer) => answer.status === "MATCH")));
});

test("a stale search or zone cannot leak into another city or a different observation", async () => {
  await core.boot({ manifest, cities }, storage());
  await core.selectCity("demo");
  await core.openPlace(cafe.place_id);
  core.setZone(core.getState().bundle.zones[0].zone_id);
  const observation = await core.addObservation({
    placeId: demo.places[0].place_id,
    factType: "seen_on_site",
    observedAt: "2026-12-11",
    note: "示例现场说明",
  });
  assert.equal(observation.zone_id, null);
  await assert.rejects(core.exportObservationPackage(observation.id), /terms/);
  const exported = JSON.parse(
    await core.exportObservationPackage(observation.id, {
      version: "2026-12-07",
      accepted_at: new Date().toISOString(),
    }),
  );
  assert.equal(exported.not_delivered, true);
  await core.search("不存在的地点", { areaId: "other-area" });
  await core.selectCity("shenzhen");
  assert.equal(core.getState().searchAreaId, null);
  assert.equal(core.getState().searchText, "");
  assert.equal(core.getState().places.length, cities.shenzhen.places.length);
  const map = loadPage("map");
  await map.onShow();
  assert.equal(map.data.total, cities.shenzhen.places.length);
  assert.doesNotMatch(code("pages/map/index"), /wx\.getLocation/);
});

test("guided contribution picks a place by name and shows its public label", async () => {
  await core.boot({ manifest, cities }, storage());
  await core.openPlace(cafe.place_id);
  const page = loadPage("records");
  page.onLoad();
  await page.onShow();
  assert.equal(page.data.places[page.data.placeIndex].name, cafe.display_name);
  page.chooseIntent({ currentTarget: { dataset: { kind: "presence" } } });
  page.beginIntent();
  assert.equal(page.data.step, 2);
  const different = page.data.places.findIndex((place) => place.id !== cafe.place_id);
  page.onPlaceChange({ detail: { value: different } });
  const update = (field, value, list) =>
    page.change({ currentTarget: { dataset: { index: 0, field, list } }, detail: { value } });
  assert.equal(page.data.items[0].zone, "");
  update("answer", 0, "choices");
  page.append();
  page.change({
    currentTarget: { dataset: { index: 1, field: "include" } },
    detail: { value: false },
  });
  page.nextStep();
  assert.equal(page.data.step, 3);
  page.nextStep();
  assert.equal(page.data.step, 4);
  await page.saveVisit();
  const draft = core.getState().drafts.find((d) => d.visit);
  assert.equal(draft.visit.facts.length, 2);
  const wire = core.packageVisit(draft.visit, false);
  assert.equal(wire.contribution.items.length, 1);
  assert.equal(wire.contribution.items[0].allow_summary, false);
  assert.equal(wire.contribution.items[0].answer, "经过");
  await page.onShow();
  assert.equal(page.data.placeId, page.data.places[different].id);
  assert.notEqual(page.data.placeId, cafe.place_id);
});
