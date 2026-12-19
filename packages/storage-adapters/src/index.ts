/**
 * Local personal data: adapters, migrations, validation, export/import.
 *
 * Everything here is *personal* data. It is stored on this device only, it is
 * never uploaded, and it never enters a public dataset. The export path is the
 * only way it leaves, and the user has to ask for it.
 */
export const PERSONAL_SCHEMA_VERSION = 1;
export const EXPORT_SCHEMA = "petaccess-personal/1";
export const MAX_IMPORT_BYTES = 2 * 1024 * 1024;

const NAMESPACE = "pa:v1:";

export interface StorageAdapter {
  readonly kind: "memory" | "indexeddb" | "wechat";
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
  keys(): Promise<string[]>;
}

export class StorageUnavailableError extends Error {}
export class StorageQuotaError extends Error {}

export class MemoryStorage implements StorageAdapter {
  readonly kind = "memory" as const;
  readonly #data = new Map<string, string>();
  async get(key: string): Promise<string | null> {
    return this.#data.has(key) ? (this.#data.get(key) ?? null) : null;
  }
  async set(key: string, value: string): Promise<void> {
    this.#data.set(key, value);
  }
  async remove(key: string): Promise<void> {
    this.#data.delete(key);
  }
  async keys(): Promise<string[]> {
    return [...this.#data.keys()];
  }
}

/** Browser adapter. Falls back is the caller's job, never a silent downgrade. */
export class IndexedDbStorage implements StorageAdapter {
  readonly kind = "indexeddb" as const;
  readonly #dbName: string;
  #db: IDBDatabase | null = null;

  constructor(dbName = "petaccess-personal") {
    this.#dbName = dbName;
  }

  async #open(): Promise<IDBDatabase> {
    if (this.#db) return this.#db;
    if (typeof indexedDB === "undefined") {
      throw new StorageUnavailableError("IndexedDB is not available in this environment");
    }
    this.#db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(this.#dbName, 1);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains("kv")) db.createObjectStore("kv");
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(new StorageUnavailableError(String(request.error)));
      request.onblocked = () =>
        reject(new StorageUnavailableError("IndexedDB blocked by another tab"));
    });
    return this.#db;
  }

  async #tx(
    mode: IDBTransactionMode,
    run: (store: IDBObjectStore) => IDBRequest,
  ): Promise<unknown> {
    const db = await this.#open();
    return new Promise((resolve, reject) => {
      const tx = db.transaction("kv", mode);
      const request = run(tx.objectStore("kv"));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => {
        const error = request.error;
        if (error && error.name === "QuotaExceededError")
          reject(new StorageQuotaError("local quota exceeded"));
        else reject(new StorageUnavailableError(String(error)));
      };
      tx.onabort = () => reject(new StorageUnavailableError("transaction aborted"));
    });
  }

  async get(key: string): Promise<string | null> {
    const value = await this.#tx("readonly", (store) => store.get(key));
    return typeof value === "string" ? value : null;
  }
  async set(key: string, value: string): Promise<void> {
    await this.#tx("readwrite", (store) => store.put(value, key));
  }
  async remove(key: string): Promise<void> {
    await this.#tx("readwrite", (store) => store.delete(key));
  }
  async keys(): Promise<string[]> {
    const keys = await this.#tx("readonly", (store) => store.getAllKeys());
    return Array.isArray(keys) ? keys.filter((key): key is string => typeof key === "string") : [];
  }
}

export interface WechatStorageApi {
  getStorageSync(key: string): unknown;
  setStorageSync(key: string, value: unknown): void;
  removeStorageSync(key: string): void;
  getStorageInfoSync(): { keys: string[] };
}

/**
 * Mini Program adapter. Synchronous under the hood, wrapped in the same async
 * contract so page code is identical on both platforms.
 */
export class WechatStorage implements StorageAdapter {
  readonly kind = "wechat" as const;
  readonly #wx: WechatStorageApi;
  constructor(wxApi: WechatStorageApi) {
    this.#wx = wxApi;
  }
  async get(key: string): Promise<string | null> {
    const value = this.#wx.getStorageSync(key);
    return typeof value === "string" ? value : null;
  }
  async set(key: string, value: string): Promise<void> {
    try {
      this.#wx.setStorageSync(key, value);
    } catch (error) {
      throw new StorageQuotaError(String(error));
    }
  }
  async remove(key: string): Promise<void> {
    this.#wx.removeStorageSync(key);
  }
  async keys(): Promise<string[]> {
    return this.#wx.getStorageInfoSync().keys;
  }
}

export interface PetProfile {
  id: string;
  name: string;
  species: "dog" | "cat" | "other";
  breed: string | null;
  weight_kg: number | null;
  shoulder_height_cm: number | null;
  service_role: "none" | "in_training" | "working" | "unknown";
  /**
   * Everything below exists because a rule can depend on it: age and neutering
   * appear in venue policies, handling decides whether "enter" is even the right
   * action, and vaccination dates are checked at some doors. Nothing here is a
   * location or a household record.
   */
  birthday: string | null;
  neutered: boolean | null;
  handling: "leash" | "harness" | "carrier" | "free" | null;
  friendly_with_children: "unknown" | "friendly" | "cautious";
  friendly_with_dogs: "unknown" | "friendly" | "cautious";
  vaccination_valid_until: string | null;
  vaccination_note: string | null;
  gear: string[];
  confirmed_by_user: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface CoexistencePreferences {
  /** Which kinds of answer the person wants surfaced first. */
  focus_animal_allowed_spaces: boolean;
  focus_animal_restricted_spaces: boolean;
  focus_observed_presence: boolean;
  focus_indoor_outdoor_zones: boolean;
  focus_ground_contact: boolean;
  focus_management_measures: boolean;
  focus_freshness: boolean;
}

export interface UserPreferences {
  coexistence: CoexistencePreferences;
  query_role: "browse_public_facts" | "with_animal" | "personal_coexistence_preference";
}

export interface FavoriteRecord {
  place_id: string;
  city_id: string;
  added_at: string;
}

export interface RecentHistoryEntry {
  place_id: string;
  city_id: string;
  visited_at: string;
}

export interface PersonalObservation {
  id: string;
  place_id: string;
  city_id: string;
  zone_id: string | null;
  fact_type: string;
  observed_at: string;
  note: string | null;
  created_at: string;
}

export type ContributionState =
  | "DRAFT"
  | "SAVED_LOCAL"
  | "EXPORTED"
  | "DELIVERED"
  | "PENDING_REVIEW"
  | "APPROVED"
  | "PUBLISHED"
  | "REJECTED";

export interface ContributionDraft {
  visit?: import("./visit.ts").Visit;
  id: string;
  kind:
    | "new_place"
    | "place_correction"
    | "new_rule"
    | "rule_change"
    | "animal_observation"
    | "staff_response"
    | "facility"
    | "evidence";
  place_id: string;
  city_id: string;
  fields: Record<string, string | number | boolean | null>;
  source_url: string | null;
  observed_at: string | null;
  state: ContributionState;
  created_at: string;
  exported_at: string | null;
}

export interface LocalSettings {
  selected_pet_id: string | null;
  city_id: string | null;
  dataset_version: string | null;
  data_last_checked_at: string | null;
}

export interface PersonalSnapshot {
  pets: PetProfile[];
  preferences: UserPreferences;
  favorites: FavoriteRecord[];
  watches: FavoriteRecord[];
  history: RecentHistoryEntry[];
  observations: PersonalObservation[];
  drafts: ContributionDraft[];
  settings: LocalSettings;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  coexistence: {
    focus_animal_allowed_spaces: true,
    focus_animal_restricted_spaces: true,
    focus_observed_presence: true,
    focus_indoor_outdoor_zones: false,
    focus_ground_contact: false,
    focus_management_measures: true,
    focus_freshness: true,
  },
  query_role: "browse_public_facts",
};

export const DEFAULT_SETTINGS: LocalSettings = {
  selected_pet_id: null,
  city_id: null,
  dataset_version: null,
  data_last_checked_at: null,
};

const KEYS = {
  meta: `${NAMESPACE}meta`,
  pets: `${NAMESPACE}pets`,
  preferences: `${NAMESPACE}preferences`,
  favorites: `${NAMESPACE}favorites`,
  watches: `${NAMESPACE}watches`,
  history: `${NAMESPACE}history`,
  observations: `${NAMESPACE}observations`,
  drafts: `${NAMESPACE}drafts`,
  settings: `${NAMESPACE}settings`,
} as const;

export interface MigrationReport {
  from: number | null;
  to: number;
  migrated_keys: string[];
  dropped_invalid_records: number;
}

export class LocalPersonalRepository {
  readonly #storage: StorageAdapter;
  #migration: MigrationReport | null = null;

  constructor(storage: StorageAdapter) {
    this.#storage = storage;
  }

  get storageKind(): StorageAdapter["kind"] {
    return this.#storage.kind;
  }

  get lastMigration(): MigrationReport | null {
    return this.#migration;
  }

  async #readJson<T>(key: string, fallback: T): Promise<T> {
    const raw = await this.#storage.get(key);
    if (raw == null) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      // A corrupted record degrades that record, never the whole app.
      return fallback;
    }
  }

  async #writeJson(key: string, value: unknown): Promise<void> {
    await this.#storage.set(key, JSON.stringify(value));
  }

  /** Idempotent; safe to call on every boot and after an app update. */
  async migrate(): Promise<MigrationReport> {
    const meta = await this.#readJson<{ schema_version?: number }>(KEYS.meta, {});
    const from = meta.schema_version ?? null;
    // A store written by a newer client is read-only here: rewriting it would
    // destroy fields this build does not understand.
    if (from != null && from > PERSONAL_SCHEMA_VERSION) {
      throw new StorageUnavailableError(
        `personal store schema v${from} is newer than this client (v${PERSONAL_SCHEMA_VERSION}); refusing to rewrite it`,
      );
    }

    const migratedKeys: string[] = [];
    let dropped = 0;

    if (from == null) {
      await this.#writeJson(KEYS.preferences, DEFAULT_PREFERENCES);
      await this.#writeJson(KEYS.settings, DEFAULT_SETTINGS);
      migratedKeys.push(KEYS.preferences, KEYS.settings);
    }

    // Validation runs on every boot, not only on an upgrade: a record corrupted
    // by a crash must degrade that record, not poison every later read.
    const pets = await this.#readJson<unknown[]>(KEYS.pets, []);
    const validPets = pets.filter((pet): pet is PetProfile => isPet(pet));
    if (validPets.length !== pets.length) {
      dropped += pets.length - validPets.length;
      await this.#writeJson(KEYS.pets, validPets);
      migratedKeys.push(KEYS.pets);
    }

    if (from !== PERSONAL_SCHEMA_VERSION) {
      await this.#writeJson(KEYS.meta, {
        schema_version: PERSONAL_SCHEMA_VERSION,
        migrated_at: new Date().toISOString(),
      });
    }

    this.#migration = {
      from,
      to: PERSONAL_SCHEMA_VERSION,
      migrated_keys: migratedKeys,
      dropped_invalid_records: dropped,
    };
    return this.#migration;
  }

  async listPets(): Promise<PetProfile[]> {
    return (await this.#readJson<unknown[]>(KEYS.pets, [])).filter(isPet);
  }

  async savePet(pet: PetProfile): Promise<void> {
    const pets = await this.listPets();
    const exists = pets.some((candidate) => candidate.id === pet.id);
    const next = exists
      ? pets.map((candidate) => (candidate.id === pet.id ? pet : candidate))
      : [...pets, pet];
    await this.#writeJson(KEYS.pets, next.filter(isPet));
  }

  async deletePet(id: string): Promise<void> {
    await this.#writeJson(
      KEYS.pets,
      (await this.listPets()).filter((pet) => pet.id !== id),
    );
    const settings = await this.getSettings();
    if (settings.selected_pet_id === id)
      await this.saveSettings({ ...settings, selected_pet_id: null });
  }

  async getPreferences(): Promise<UserPreferences> {
    const stored = await this.#readJson<Partial<UserPreferences>>(KEYS.preferences, {});
    return {
      coexistence: { ...DEFAULT_PREFERENCES.coexistence, ...(stored.coexistence ?? {}) },
      query_role: stored.query_role ?? DEFAULT_PREFERENCES.query_role,
    };
  }

  async savePreferences(value: UserPreferences): Promise<void> {
    await this.#writeJson(KEYS.preferences, value);
  }

  async getSettings(): Promise<LocalSettings> {
    return {
      ...DEFAULT_SETTINGS,
      ...(await this.#readJson<Partial<LocalSettings>>(KEYS.settings, {})),
    };
  }

  async saveSettings(value: LocalSettings): Promise<void> {
    await this.#writeJson(KEYS.settings, value);
  }

  async listFavorites(): Promise<FavoriteRecord[]> {
    return (await this.#readJson<unknown[]>(KEYS.favorites, [])).filter(isFavorite);
  }

  async toggleFavorite(placeId: string, cityId: string): Promise<boolean> {
    const favorites = await this.listFavorites();
    const exists = favorites.some((favorite) => favorite.place_id === placeId);
    const next = exists
      ? favorites.filter((favorite) => favorite.place_id !== placeId)
      : [...favorites, { place_id: placeId, city_id: cityId, added_at: new Date().toISOString() }];
    await this.#writeJson(KEYS.favorites, next);
    return !exists;
  }

  async isFavorite(placeId: string): Promise<boolean> {
    return (await this.listFavorites()).some((favorite) => favorite.place_id === placeId);
  }

  async listWatches(): Promise<FavoriteRecord[]> {
    return (await this.#readJson<unknown[]>(KEYS.watches, [])).filter(isFavorite);
  }

  /** 关注 = 只看这个场所的后续变化，和收藏是两份独立的本机清单。 */
  async toggleWatch(placeId: string, cityId: string): Promise<boolean> {
    const watches = await this.listWatches();
    const exists = watches.some((watch) => watch.place_id === placeId);
    const next = exists
      ? watches.filter((watch) => watch.place_id !== placeId)
      : [...watches, { place_id: placeId, city_id: cityId, added_at: new Date().toISOString() }];
    await this.#writeJson(KEYS.watches, next);
    return !exists;
  }

  async isWatched(placeId: string): Promise<boolean> {
    return (await this.listWatches()).some((watch) => watch.place_id === placeId);
  }

  async listHistory(): Promise<RecentHistoryEntry[]> {
    return (await this.#readJson<unknown[]>(KEYS.history, [])).filter(isHistory);
  }

  async recordVisit(placeId: string, cityId: string): Promise<void> {
    const history = await this.listHistory();
    const next = [
      { place_id: placeId, city_id: cityId, visited_at: new Date().toISOString() },
      ...history.filter((entry) => entry.place_id !== placeId),
    ].slice(0, 30);
    await this.#writeJson(KEYS.history, next);
  }

  async listObservations(): Promise<PersonalObservation[]> {
    return (await this.#readJson<unknown[]>(KEYS.observations, [])).filter(isObservation);
  }

  async saveObservation(observation: PersonalObservation): Promise<void> {
    const observations = await this.listObservations();
    const exists = observations.some((candidate) => candidate.id === observation.id);
    const next = exists
      ? observations.map((candidate) => (candidate.id === observation.id ? observation : candidate))
      : [...observations, observation];
    await this.#writeJson(KEYS.observations, next);
  }

  async deleteObservation(id: string): Promise<void> {
    await this.#writeJson(
      KEYS.observations,
      (await this.listObservations()).filter((item) => item.id !== id),
    );
  }

  async listDrafts(): Promise<ContributionDraft[]> {
    return (await this.#readJson<unknown[]>(KEYS.drafts, [])).filter(isDraft);
  }

  async saveDraft(draft: ContributionDraft): Promise<void> {
    const drafts = await this.listDrafts();
    const exists = drafts.some((candidate) => candidate.id === draft.id);
    const next = exists
      ? drafts.map((candidate) => (candidate.id === draft.id ? draft : candidate))
      : [...drafts, draft];
    await this.#writeJson(KEYS.drafts, next);
  }

  async deleteDraft(id: string): Promise<void> {
    await this.#writeJson(
      KEYS.drafts,
      (await this.listDrafts()).filter((draft) => draft.id !== id),
    );
  }

  async snapshot(): Promise<PersonalSnapshot> {
    return {
      pets: await this.listPets(),
      preferences: await this.getPreferences(),
      favorites: await this.listFavorites(),
      watches: await this.listWatches(),
      history: await this.listHistory(),
      observations: await this.listObservations(),
      drafts: await this.listDrafts(),
      settings: await this.getSettings(),
    };
  }

  /** The user's own copy of everything. Contains no credentials — there are none. */
  async exportAll(): Promise<string> {
    const snapshot = await this.snapshot();
    return JSON.stringify(
      {
        schema: EXPORT_SCHEMA,
        exported_at: new Date().toISOString(),
        storage: this.storageKind,
        data: snapshot,
      },
      null,
      2,
    );
  }

  /**
   * Replace personal data from an exported file. The current state is snapshotted
   * first and restored if anything fails, so a bad file cannot leave a half-import.
   */
  async importAll(raw: string): Promise<{ imported: number; replaced: boolean }> {
    if (utf8Bytes(raw) > MAX_IMPORT_BYTES) {
      throw new Error(`import file exceeds ${MAX_IMPORT_BYTES} bytes`);
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("import file is not valid JSON");
    }
    const document = parsed as { schema?: string; data?: Partial<PersonalSnapshot> };
    if (document.schema !== EXPORT_SCHEMA) {
      throw new Error(
        `unsupported import schema: ${String(document.schema)} (expected ${EXPORT_SCHEMA})`,
      );
    }
    const data = document.data;
    if (!data || typeof data !== "object") throw new Error("import file has no data section");

    const backup = await this.snapshot();
    try {
      if (Array.isArray(data.pets)) await this.#writeJson(KEYS.pets, data.pets.filter(isPet));
      if (Array.isArray(data.favorites))
        await this.#writeJson(KEYS.favorites, data.favorites.filter(isFavorite));
      if (Array.isArray(data.observations)) {
        await this.#writeJson(KEYS.observations, data.observations.filter(isObservation));
      }
      if (Array.isArray(data.drafts))
        await this.#writeJson(KEYS.drafts, data.drafts.filter(isDraft));
      if (Array.isArray(data.history))
        await this.#writeJson(KEYS.history, data.history.filter(isHistory));
      if (data.preferences) {
        await this.savePreferences({
          coexistence: {
            ...DEFAULT_PREFERENCES.coexistence,
            ...(data.preferences.coexistence ?? {}),
          },
          query_role: data.preferences.query_role ?? DEFAULT_PREFERENCES.query_role,
        });
      }
      if (data.settings) await this.saveSettings({ ...DEFAULT_SETTINGS, ...data.settings });
      return {
        imported:
          (data.pets?.length ?? 0) +
          (data.favorites?.length ?? 0) +
          (data.observations?.length ?? 0) +
          (data.drafts?.length ?? 0),
        replaced: true,
      };
    } catch (error) {
      await this.#writeJson(KEYS.pets, backup.pets);
      await this.#writeJson(KEYS.favorites, backup.favorites);
      await this.#writeJson(KEYS.observations, backup.observations);
      await this.#writeJson(KEYS.drafts, backup.drafts);
      await this.#writeJson(KEYS.history, backup.history);
      await this.savePreferences(backup.preferences);
      await this.saveSettings(backup.settings);
      throw error;
    }
  }

  /** Wipes every personal key, including the schema marker. */
  async clearAll(): Promise<void> {
    for (const key of Object.values(KEYS)) await this.#storage.remove(key);
  }

  /**
   * Contribution export: a strict whitelist. Pet profiles, history and personal
   * preferences are never part of what the user sends anywhere, and the file says
   * out loud that it has not been delivered.
   */
  /**
   * An observation becomes a contribution package. Place-level only: the package
   * names a place (and optionally a zone) and carries no coordinate, no pet and no
   * history. Whatever is not on this whitelist does not leave the device.
   */
  async exportObservation(
    observationId: string,
    attachments: { filename: string; sha256: string; bytes: number; caption: string | null }[] = [],
    terms?: { version: string; accepted_at: string },
  ): Promise<{ document: string; contribution: Record<string, unknown> }> {
    if (!terms?.version || !terms?.accepted_at) {
      throw new Error("a contribution package must carry the terms the submitter accepted");
    }
    const observation = (await this.listObservations()).find(
      (candidate) => candidate.id === observationId,
    );
    if (!observation) throw new Error(`unknown observation ${observationId}`);
    const contribution = {
      kind: "observation",
      place_id: observation.place_id,
      city_id: observation.city_id,
      zone_id: observation.zone_id,
      fact_type: observation.fact_type,
      observed_at: observation.observed_at,
      summary: observation.note,
      source_type: "contributor_observation",
      // Images are never embedded: the package names them, hashes them, and the
      // files travel beside it so a reviewer can look at the picture itself.
      attachments: attachments.length > 0 ? attachments : undefined,
    };
    const document = {
      schema: "petaccess-contribution/1",
      exported_at: new Date().toISOString(),
      submission_id: observation.id,
      revision: 1,
      contribution,
      delivery_status: "EXPORTED_BY_USER",
      not_delivered: true,
      terms: { version: terms.version, accepted_at: terms.accepted_at },
    };
    return { document: JSON.stringify(document, null, 2), contribution };
  }

  async exportContribution(
    draftId: string,
    terms?: { version: string; accepted_at: string },
  ): Promise<{ document: string; marked_as: ContributionState }> {
    const draft = (await this.listDrafts()).find((candidate) => candidate.id === draftId);
    if (!draft) throw new Error(`unknown contribution draft ${draftId}`);
    if (draft.visit) throw new Error("请在记录中心选择要分享的事实");
    if (!terms?.version || !terms.accepted_at || !Number.isFinite(Date.parse(terms.accepted_at))) {
      throw new Error("a contribution draft needs the submitter's accepted terms");
    }
    const document = {
      schema: "petaccess-contribution/1",
      exported_at: new Date().toISOString(),
      submission_id: draft.id,
      revision: Number(draft.fields.revision ?? 1),
      terms,
      contribution: {
        zone_id: draft.fields.zone_id ?? null,
        kind: draft.kind,
        place_id: draft.place_id,
        city_id: draft.city_id,
        fields: draft.fields,
        source_url: draft.source_url,
        observed_at: draft.observed_at,
      },
      delivery_status: "EXPORTED_BY_USER",
      not_delivered: true,
    };
    await this.saveDraft({ ...draft, state: "EXPORTED", exported_at: document.exported_at });
    return { document: JSON.stringify(document, null, 2), marked_as: "EXPORTED" };
  }
}

/** UTF-8 byte length without Buffer/TextEncoder (Mini Program safe). */
export function utf8Bytes(value: string): number {
  let bytes = 0;
  for (const character of value) {
    const codePoint = character.codePointAt(0) ?? 0;
    bytes += codePoint < 0x80 ? 1 : codePoint < 0x800 ? 2 : codePoint < 0x10000 ? 3 : 4;
  }
  return bytes;
}

function isNonEmpty(value: unknown): value is string {
  return typeof value === "string" && value.trim().length > 0;
}

function isPet(value: unknown): value is PetProfile {
  if (value == null || typeof value !== "object") return false;
  const pet = value as Partial<PetProfile>;
  return (
    isNonEmpty(pet.id) &&
    isNonEmpty(pet.name) &&
    (pet.species === "dog" || pet.species === "cat" || pet.species === "other") &&
    isNonEmpty(pet.created_at)
  );
}

function isFavorite(value: unknown): value is FavoriteRecord {
  if (value == null || typeof value !== "object") return false;
  const favorite = value as Partial<FavoriteRecord>;
  return isNonEmpty(favorite.place_id) && isNonEmpty(favorite.city_id);
}

function isObservation(value: unknown): value is PersonalObservation {
  if (value == null || typeof value !== "object") return false;
  const observation = value as Partial<PersonalObservation>;
  return (
    isNonEmpty(observation.id) &&
    isNonEmpty(observation.place_id) &&
    isNonEmpty(observation.observed_at)
  );
}

function isDraft(value: unknown): value is ContributionDraft {
  if (value == null || typeof value !== "object") return false;
  const draft = value as Partial<ContributionDraft>;
  return isNonEmpty(draft.id) && isNonEmpty(draft.place_id) && isNonEmpty(draft.kind);
}

function isHistory(value: unknown): value is RecentHistoryEntry {
  if (value == null || typeof value !== "object") return false;
  const entry = value as Partial<RecentHistoryEntry>;
  return isNonEmpty(entry.place_id) && isNonEmpty(entry.visited_at);
}
export * from "./visit.ts";
export * from "./leads.ts";
