import { test } from "node:test";
import assert from "node:assert/strict";
import {
  newVisit,
  fact,
  packageVisit,
  readReceipt,
  periods,
} from "../../packages/storage-adapters/src/visit.ts";
import { leads, amap } from "../../packages/storage-adapters/src/leads.ts";
import { openRegistry } from "../../tools/intake/registry.mjs";
const key = "a".repeat(64);
const data = {
  demo: {
    places: [{ place_id: "cafe", display_name: "虚构餐厅" }],
    zones: [{ place_id: "cafe", zone_id: "patio", display_name: "露台" }],
    rules: [{ place_id: "cafe", id: "signage" }],
  },
};
function visit() {
  const v = newVisit("visit-01", "demo", "2026.12");
  v.place = "cafe";
  v.period = periods[6];
  v.facts = [
    { ...fact("one"), zone: "patio", origin: "亲眼看到", answer: "进入" },
    { ...fact("two", "staff"), origin: "亲耳听到", answer: "要求调整" },
    { ...fact("three", "dispute"), note: "私密备注", include: false },
  ];
  return v;
}
const decision = {
  id: "visit-01",
  revision: 1,
  item: "one",
  reviewer: "值班人",
  reason: "已核验",
  summary: "露台观察到一只犬",
  confirmed: true,
  source: "现场材料",
};
test("month precision, separate consent and private items stay intact", () => {
  const v = visit(),
    p = packageVisit(v, false);
  assert.equal(p.contribution.observed_at.length, 7);
  assert.equal(p.contribution.items.length, 2);
  assert.ok(!JSON.stringify(p).includes("私密备注"));
  assert.equal(p.contribution.items[0].allow_summary, false);
  assert.equal(p.contribution.items[0].animal, "身份不确定");
  v.facts[0].note = "13812345678";
  assert.throws(() => packageVisit(v, true));
  v.facts[0].note = "";
  v.facts[0].origin = "他人转述";
  assert.equal(packageVisit(v, true).contribution.items[0].allow_summary, false);
});
test("retry, conflict, private ownership, partial review, publish, withdraw and immutable audit", () => {
  const db = openRegistry(":memory:", data),
    v = visit(),
    p = packageVisit(v, true);
  const r = db.receive(p, key);
  assert.deepEqual(r, db.receive(packageVisit(v, true), key));
  assert.equal(db.all().length, 1);
  assert.throws(() => db.read(v.id, "b".repeat(64)));
  assert.throws(() => db.withdraw(v.id, "b".repeat(64)));
  assert.throws(() => db.receive(packageVisit(v, false), key));
  assert.deepEqual(readReceipt(JSON.stringify(r), v), JSON.parse(JSON.stringify(r)));
  assert.throws(() => readReceipt(JSON.stringify({ ...r, items: [r.items[0], r.items[0]] }), v));
  assert.throws(() => db.review({ ...decision, status: "published" }));
  db.review({ ...decision, item: "two", status: "hold" });
  db.review({ ...decision, status: "approved" });
  assert.deepEqual(db.feed("cafe"), []);
  assert.throws(() => db.review({ ...decision, status: "published", summary: "13812345678" }));
  const out = db.review({ ...decision, status: "published" });
  assert.deepEqual(
    out.items.map((i) => i.status),
    ["published", "hold"],
  );
  assert.equal(db.feed("cafe")[0].summary, decision.summary);
  assert.equal(db.feed("cafe")[0].day.length, 7);
  assert.ok(!JSON.stringify(db.feed("cafe")).includes("值班人"));
  db.withdraw(v.id, key);
  assert.deepEqual(db.feed("cafe"), []);
  assert.throws(() => db.review({ ...decision, status: "approved" }));
  assert.equal(db.history(v.id).length, 5);
  assert.equal(db.all()[0].packet.contribution.items.length, 0);
  db.close();
});
test("untrusted fields, foreign zone, no consent and forged publication are rejected", () => {
  const db = openRegistry(":memory:", data),
    p = packageVisit(visit(), false);
  for (const change of [
    (q) => delete q.terms,
    (q) => (q.track = "test"),
    (q) => (q.contribution.items[0].zone_id = "other"),
    (q) => (q.contribution.items[0].allow_summary = true),
  ]) {
    const bad = structuredClone(p);
    change(bad);
    assert.throws(() => db.receive(bad, key));
  }
  db.receive(p, key);
  db.review({ ...decision, status: "approved" });
  assert.throws(() => db.review({ ...decision, status: "published" }));
  db.close();
});
test("a revision supersedes the attachment decision, keeps history and prevents stale approval", () => {
  const db = openRegistry(":memory:", data),
    v = visit(),
    p = packageVisit(v, true);
  const r = db.receive(p, key, { hash: "test", data: "private" });
  assert.equal(r.items.length, 3);
  assert.throws(() => db.review({ ...decision, item: "attachment", status: "approved" }));
  db.review({ ...decision, item: "attachment", status: "rejected" });
  assert.equal(db.all()[0].picture, null);
  db.review({ ...decision, status: "hold" });
  v.revision++;
  assert.equal(db.receive(packageVisit(v, true), key).items.length, 2);
  assert.throws(() => db.review({ ...decision, status: "approved" }));
  assert.throws(() => db.receive(p, key));
  assert.equal(db.history(v.id).length, 4);
  db.close();
});
test("event merge references a matching report without erasing the input", () => {
  const db = openRegistry(":memory:", data),
    v = visit(),
    p = packageVisit(v, true);
  db.receive(p, key);
  assert.throws(() => db.review({ ...decision, status: "merged", mergeInto: "bad" }));
  db.receive({ ...p, submission_id: "visit-02" }, key);
  db.review({ ...decision, status: "merged", mergeInto: "visit-02" });
  assert.equal(db.all().length, 2);
  assert.ok(db.history(v.id)[1].detail.includes("visit-02"));
  db.close();
});
test("lead directory never supplies rule effects or presumed coordinates", () => {
  assert.equal(new Set(leads.map((l) => l.id)).size, 20);
  assert.ok(leads.every((l) => !l.effect && !l.latitude && l.url.includes("gov.cn")));
  assert.equal(new URL(amap.search("深圳", "A & B")).searchParams.get("keyword"), "A & B");
});
