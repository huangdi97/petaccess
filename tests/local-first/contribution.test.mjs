import { test } from "node:test";
import assert from "node:assert/strict";

import {
  LocalPersonalRepository,
  MemoryStorage,
} from "../../packages/storage-adapters/src/index.ts";

function observation(overrides = {}) {
  return {
    id: "obs-1",
    place_id: "11111111-1111-4111-8111-111111111111",
    city_id: "demo",
    zone_id: null,
    fact_type: "observed_animal_present",
    observed_at: "2026-12-07T09:00:00",
    note: "牵引犬沿步道行走",
    created_at: "2026-12-07T09:01:00",
    ...overrides,
  };
}

const TERMS = { version: "2026-12-07", accepted_at: "2026-12-07T09:00:00" };

async function repoWith(entry) {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  await repo.saveObservation(entry);
  return repo;
}

test("an observation exports as a place-level contribution package", async () => {
  const repo = await repoWith(observation());
  const { document } = await repo.exportObservation("obs-1", [], TERMS);
  const parsed = JSON.parse(document);
  assert.equal(parsed.schema, "petaccess-contribution/1");
  assert.equal(parsed.contribution.kind, "observation");
  assert.equal(parsed.contribution.place_id, "11111111-1111-4111-8111-111111111111");
  assert.equal(parsed.delivery_status, "EXPORTED_BY_USER");
  assert.equal(parsed.not_delivered, true);
});

test("the package is what the maintainer CLI expects", async () => {
  const repo = await repoWith(observation());
  const { document } = await repo.exportObservation("obs-1", [], TERMS);
  const parsed = JSON.parse(document);
  // cli import-contributions rejects a document without these
  assert.ok(parsed.schema && parsed.contribution?.place_id && parsed.contribution?.kind);
});

test("nothing personal or positional leaves the device", async () => {
  const repo = await repoWith(observation({ zone_id: "22222222-2222-4222-8222-222222222222" }));
  const { document } = await repo.exportObservation("obs-1", [], TERMS);
  assert.ok(!/(^|\W)(lat|lng|latitude|longitude|location|coordinate)(\W|$)/i.test(document));
  assert.ok(!/(^|[^a-z])(pet|favourite|favorite|history|preference)([^a-z]|$)/i.test(document));
});

test("a zone makes the package more specific without adding a coordinate", async () => {
  const repo = await repoWith(observation({ zone_id: "22222222-2222-4222-8222-222222222222" }));
  const parsed = JSON.parse((await repo.exportObservation("obs-1", [], TERMS)).document);
  assert.equal(parsed.contribution.zone_id, "22222222-2222-4222-8222-222222222222");
  assert.equal(Object.keys(parsed.contribution).includes("lat"), false);
});

test("exporting an unknown observation fails loudly", async () => {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  await assert.rejects(() => repo.exportObservation("nope", [], TERMS), /unknown observation/);
});

test("an attached image travels as metadata, never as bytes", async () => {
  const repo = await repoWith(observation());
  const { document } = await repo.exportObservation(
    "obs-1",
    [{ filename: "sign.jpg", sha256: "a".repeat(64), bytes: 1234, caption: "告示牌" }],
    TERMS,
  );
  const parsed = JSON.parse(document);
  assert.equal(parsed.contribution.attachments.length, 1);
  assert.equal(parsed.contribution.attachments[0].filename, "sign.jpg");
  assert.equal(parsed.contribution.attachments[0].sha256, "a".repeat(64));
  assert.ok(!/base64|data:image/i.test(document));
});

test("no attachments key appears when none were supplied", async () => {
  const repo = await repoWith(observation());
  const parsed = JSON.parse((await repo.exportObservation("obs-1", [], TERMS)).document);
  assert.equal("attachments" in parsed.contribution, false);
});

test("a package without an accepted terms version is refused", async () => {
  const repo = await repoWith(observation());
  await assert.rejects(() => repo.exportObservation("obs-1", [], undefined), /terms/);
});

test("the package records which terms version was accepted", async () => {
  const repo = await repoWith(observation());
  const parsed = JSON.parse((await repo.exportObservation("obs-1", [], TERMS)).document);
  assert.equal(parsed.terms.version, "2026-12-07");
  assert.equal(parsed.terms.accepted_at, "2026-12-07T09:00:00");
});
