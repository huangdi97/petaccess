import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  gcj02ToWgs84,
  outOfChina,
  toProviderDatum,
  wgs84ToGcj02,
} from "../../apps/client-h5/src/static/coords.ts";
import {
  createMapProvider,
  readProviderConfig,
} from "../../apps/client-h5/src/static/map-provider.ts";

test("the offset is applied inside China and nowhere else", () => {
  assert.equal(outOfChina({ lat: 22.54, lng: 114.06 }), false, "Shenzhen is inside");
  assert.equal(outOfChina({ lat: 35.68, lng: 139.69 }), true, "Tokyo is outside");
  const tokyo = wgs84ToGcj02({ lat: 35.68, lng: 139.69 });
  assert.deepEqual(tokyo, { lat: 35.68, lng: 139.69 }, "no offset outside China");
});

test("a Beijing coordinate lands where 高德 would put it", () => {
  const gcj = wgs84ToGcj02({ lat: 39.9087, lng: 116.3975 });
  assert.ok(gcj.lat > 39.908 && gcj.lat < 39.912, `lat shifted plausibly: ${gcj.lat}`);
  assert.ok(gcj.lng > 116.4 && gcj.lng < 116.41, `lng shifted plausibly: ${gcj.lng}`);
  const metres = Math.hypot((gcj.lat - 39.9087) * 111_000, (gcj.lng - 116.3975) * 85_000);
  assert.ok(metres > 300 && metres < 700, `offset stays in the known 300-600m band: ${metres}`);
});

test("the round trip comes back to where it started", () => {
  for (const point of [
    { lat: 22.558213, lng: 114.035704 },
    { lat: 31.2304, lng: 121.4737 },
    { lat: 39.9087, lng: 116.3975 },
  ]) {
    const back = gcj02ToWgs84(wgs84ToGcj02(point));
    assert.ok(Math.abs(back.lat - point.lat) < 1e-6, `lat round trip ${point.lat}`);
    assert.ok(Math.abs(back.lng - point.lng) < 1e-6, `lng round trip ${point.lng}`);
  }
});

test("the datum switch converts once and does not double convert", () => {
  const point = { lat: 22.558213, lng: 114.035704 };
  assert.deepEqual(toProviderDatum(point, "gcj02"), point, "gcj02 data passes through");
  assert.deepEqual(toProviderDatum(point, "wgs84"), wgs84ToGcj02(point));
});

test("no key means no basemap, and that is a valid provider", () => {
  const config = readProviderConfig({});
  assert.equal(config.key, "");
  assert.equal(config.datum, "wgs84", "unknown datum is treated as WGS-84");

  const provider = createMapProvider(config);
  assert.equal(provider.id, "none");
  assert.equal(provider.hasBasemap, false, "the page falls back instead of failing");
});

test("a key switches the provider without touching the page", () => {
  const config = readProviderConfig({
    VITE_AMAP_KEY: "  test-key  ",
    VITE_AMAP_SECURITY_CODE: "test-code",
    VITE_AMAP_DATUM: "gcj02",
  });
  assert.equal(config.key, "test-key", "whitespace is trimmed");
  assert.equal(config.datum, "gcj02");

  const provider = createMapProvider(config);
  assert.equal(provider.id, "amap");
  assert.equal(provider.hasBasemap, true);
});

test("the page asks the provider instead of hard-coding a vendor", () => {
  const view = readFileSync(
    new URL("../../apps/client-h5/src/static/views/StaticMapView.vue", import.meta.url),
    "utf8",
  );
  assert.match(view, /from "\.\.\/map-provider"/, "the view imports the boundary");
  assert.ok(!view.includes("webapi.amap.com"), "no vendor URL leaks into the page");
});
