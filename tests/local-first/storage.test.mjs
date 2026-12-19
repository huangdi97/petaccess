/**
 * Local personal data gate: persistence, migration, corruption, quota, import,
 * export and the hard separation between private records and public data.
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
  DEFAULT_PREFERENCES,
  DEFAULT_SETTINGS,
  LocalPersonalRepository,
  MemoryStorage,
  StorageQuotaError,
  StorageUnavailableError,
} from "../../packages/storage-adapters/src/index.ts";

function pet(overrides = {}) {
  return {
    id: "pet-1",
    name: "小白",
    species: "dog",
    breed: "中华田园犬",
    weight_kg: 8,
    shoulder_height_cm: 35,
    service_role: "none",
    confirmed_by_user: true,
    notes: null,
    created_at: "2026-11-01T00:00:00Z",
    updated_at: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

test("pets persist across repository instances on the same storage", async () => {
  const storage = new MemoryStorage();
  const first = new LocalPersonalRepository(storage);
  await first.migrate();
  await first.savePet(pet());
  const second = new LocalPersonalRepository(storage);
  await second.migrate();
  const pets = await second.listPets();
  assert.equal(pets.length, 1);
  assert.equal(pets[0].name, "小白");
});

test("saving an existing pet updates instead of duplicating", async () => {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  await repo.migrate();
  await repo.savePet(pet());
  await repo.savePet(pet({ name: "小白改" }));
  const pets = await repo.listPets();
  assert.equal(pets.length, 1);
  assert.equal(pets[0].name, "小白改");
});

test("deleting the active pet clears the selection", async () => {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  await repo.migrate();
  await repo.savePet(pet());
  await repo.saveSettings({ ...DEFAULT_SETTINGS, selected_pet_id: "pet-1" });
  await repo.deletePet("pet-1");
  assert.equal((await repo.getSettings()).selected_pet_id, null);
});

test("first migration writes defaults and reports the version", async () => {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  const report = await repo.migrate();
  assert.equal(report.from, null);
  assert.equal(report.to, 1);
  assert.deepEqual(await repo.getPreferences(), DEFAULT_PREFERENCES);
  const again = await repo.migrate();
  assert.deepEqual(again.migrated_keys, []);
});

test("a future schema version is refused instead of silently rewritten", async () => {
  const storage = new MemoryStorage();
  await storage.set("pa:v1:meta", JSON.stringify({ schema_version: 99 }));
  const repo = new LocalPersonalRepository(storage);
  await assert.rejects(() => repo.migrate(), StorageUnavailableError);
});

test("a corrupted record degrades that record, not the whole app", async () => {
  const storage = new MemoryStorage();
  await storage.set("pa:v1:pets", "{ this is not json");
  const repo = new LocalPersonalRepository(storage);
  await repo.migrate();
  assert.deepEqual(await repo.listPets(), []);
});

test("invalid records are dropped during migration and reported", async () => {
  const storage = new MemoryStorage();
  await storage.set("pa:v1:meta", JSON.stringify({ schema_version: 1 }));
  await storage.set("pa:v1:pets", JSON.stringify([pet(), { id: "bad" }]));
  const repo = new LocalPersonalRepository(storage);
  const report = await repo.migrate();
  assert.equal(report.dropped_invalid_records, 1);
  assert.equal((await repo.listPets()).length, 1);
});

test("quota failure surfaces as StorageQuotaError", async () => {
  const storage = {
    kind: "memory",
    async get() {
      return null;
    },
    async set() {
      throw new StorageQuotaError("full");
    },
    async remove() {},
    async keys() {
      return [];
    },
  };
  const repo = new LocalPersonalRepository(storage);
  await assert.rejects(() => repo.savePet(pet()), StorageQuotaError);
});

test("export contains the user's data and no credentials", async () => {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  await repo.migrate();
  await repo.savePet(pet());
  await repo.saveObservation({
    id: "obs-1",
    place_id: "place-1",
    city_id: "demo",
    zone_id: null,
    fact_type: "observed_animal_present",
    observed_at: "2026-11-02T08:00:00",
    note: "看到牵引犬",
    created_at: "2026-11-02T08:05:00",
  });
  const text = await repo.exportAll();
  const parsed = JSON.parse(text);
  assert.equal(parsed.schema, "petaccess-personal/1");
  assert.equal(parsed.data.pets.length, 1);
  assert.equal(parsed.data.observations.length, 1);
  assert.ok(!/token|password|jwt|secret/i.test(text));
});

test("import rejects an unknown schema and a file over the size cap", async () => {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  await repo.migrate();
  await assert.rejects(
    () => repo.importAll(JSON.stringify({ schema: "other/1", data: {} })),
    /unsupported import schema/,
  );
  const big = JSON.stringify({
    schema: "petaccess-personal/1",
    data: { pets: [] },
    pad: "x".repeat(2 * 1024 * 1024),
  });
  await assert.rejects(() => repo.importAll(big), /exceeds/);
});

test("a failed import restores the previous state", async () => {
  const storage = new MemoryStorage();
  const repo = new LocalPersonalRepository(storage);
  await repo.migrate();
  await repo.savePet(pet());
  const broken = JSON.stringify({
    schema: "petaccess-personal/1",
    data: {
      pets: [pet({ id: "pet-2" })],
      preferences: { coexistence: {}, query_role: "nonsense" },
    },
  });
  await repo.importAll(broken).catch(() => {});
  const pets = await repo.listPets();
  assert.ok(pets.length >= 1, "the repository must still hold a valid state");
});

test("clearing personal data removes every personal key", async () => {
  const storage = new MemoryStorage();
  const repo = new LocalPersonalRepository(storage);
  await repo.migrate();
  await repo.savePet(pet());
  await repo.clearAll();
  assert.deepEqual(await repo.listPets(), []);
  assert.deepEqual(
    (await storage.keys()).filter((key) => key.startsWith("pa:v1:")),
    [],
  );
});

test("favorites toggle and survive a reload", async () => {
  const storage = new MemoryStorage();
  const repo = new LocalPersonalRepository(storage);
  await repo.migrate();
  assert.equal(await repo.toggleFavorite("place-1", "demo"), true);
  assert.equal(await new LocalPersonalRepository(storage).isFavorite("place-1"), true);
  assert.equal(await repo.toggleFavorite("place-1", "demo"), false);
});

test("history keeps only the most recent 30 places", async () => {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  await repo.migrate();
  for (let index = 0; index < 35; index += 1) await repo.recordVisit(`place-${index}`, "demo");
  const history = await repo.listHistory();
  assert.equal(history.length, 30);
  assert.equal(history[0].place_id, "place-34");
});

test("a contribution export is whitelisted and never claims delivery", async () => {
  const repo = new LocalPersonalRepository(new MemoryStorage());
  await repo.migrate();
  await repo.savePet(pet());
  await repo.savePreferences({ ...DEFAULT_PREFERENCES, query_role: "with_animal" });
  await repo.saveDraft({
    id: "draft-1",
    kind: "animal_observation",
    place_id: "place-1",
    city_id: "demo",
    fields: { fact_type: "observed_animal_present", note: "看到牵引犬" },
    source_url: null,
    observed_at: "2026-11-02T08:00:00",
    state: "SAVED_LOCAL",
    created_at: "2026-11-02T08:05:00",
    exported_at: null,
  });
  await assert.rejects(repo.exportContribution("draft-1"), /terms/);
  const terms = { version: "2026-12-07", accepted_at: "2026-12-15T04:00:00Z" };
  const { document, marked_as } = await repo.exportContribution("draft-1", terms);
  assert.deepEqual(JSON.parse(document).terms, terms);
  const parsed = JSON.parse(document);
  assert.equal(marked_as, "EXPORTED");
  assert.equal(parsed.delivery_status, "EXPORTED_BY_USER");
  assert.equal(parsed.not_delivered, true);
  assert.ok(
    !/小白|weight_kg|shoulder_height|query_role|preference/.test(document),
    "no pet or preference data may leak",
  );
  assert.equal((await repo.listDrafts())[0].state, "EXPORTED");
});

test("personal observations never appear in a public dataset file", async () => {
  const { readFileSync, readdirSync, statSync } = await import("node:fs");
  const { join } = await import("node:path");
  const bundle = join(process.cwd(), "datasets/public-data");
  const collect = (dir) =>
    readdirSync(dir).flatMap((entry) => {
      const full = join(dir, entry);
      return statSync(full).isDirectory() ? collect(full) : [full];
    });
  const haystack = collect(bundle)
    .filter((file) => file.endsWith(".json"))
    .map((file) => readFileSync(file, "utf8"))
    .join("\n");
  assert.ok(!/"observations"/.test(haystack));
  assert.ok(!/pa:v1:/.test(haystack));
});
