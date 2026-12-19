import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { demoMap } from "../../apps/client-h5/src/static/demo-map.ts";
import { assessAreas, summarizeAreas } from "../../apps/client-h5/src/static/listing.ts";

const load = (part) =>
  JSON.parse(
    readFileSync(
      new URL(`../../datasets/public-data/cities/demo/${part}.json`, import.meta.url),
      "utf8",
    ),
  );
const places = load("places");
const cafe = places.find((p) => p.category === "restaurant");
const rules = load("rules").filter((r) => r.place_id === cafe.place_id);
const zones = load("zones").filter((z) => z.place_id === cafe.place_id);
function assess(action = "enter", service_role = "none") {
  return assessAreas(
    {
      place_id: cafe.place_id,
      animal: { species: "dog", service_role, count: 1 },
      intended_action: action,
      date_time: "2026-12-15T04:00:00Z",
    },
    rules,
    zones,
  );
}
test("the venue card keeps a restricted interior distinct from conditional outdoor seating", () => {
  const entry = summarizeAreas(assess(), "RESTRICTED", 0);
  assert.equal(entry.mixed, true);
  assert.equal(entry.primary.name, "室内");
  assert.equal(entry.primary.status, "RESTRICTED");
  assert.equal(entry.sections.find((a) => a.name.includes("户外")).status, "CONDITIONAL");
  assert.ok(entry.sections.every((a) => a.id));
});
test("dining, working dogs and observations cannot inherit the ordinary entrance restriction", () => {
  for (const areas of [assess("dine"), assess("enter", "working")]) {
    const answer = summarizeAreas(areas, "RESTRICTED", 3);
    assert.ok(answer.sections.length > 0);
    assert.equal(answer.observed, 3);
    assert.ok(answer.sections.every((a) => a.status === "UNKNOWN"));
  }
});
test("conflicting rules remain visible in a mixed venue's summary", () => {
  const sections = [
    { id: "east", name: "东区", status: "MATCH" },
    { id: "west", name: "西区", status: "CONFLICT" },
  ];
  assert.equal(summarizeAreas(sections, "all", 0).primary.id, "west");
  assert.equal(summarizeAreas([], "all", 2).primary, null);
});
test("the schematic only plots demo places with explicit fixture coordinates", () => {
  const otherCity = { ...cafe, city_id: "shenzhen" };
  assert.deepEqual(
    demoMap.project([
      { ...cafe, location: null },
      otherCity,
      { ...cafe, coordinate_source: "unknown" },
    ]),
    [],
  );
  const [only] = demoMap.project([cafe]);
  assert.equal(only.x, 50);
  assert.equal(only.y, 50);
  const pins = demoMap.project(places);
  assert.equal(
    pins.length,
    places.filter((p) => p.location && p.coordinate_source === "development_fixture").length,
  );
  assert.ok(pins.every(({ x, y }) => x > 0 && x < 100 && y > 0 && y < 100));
});
