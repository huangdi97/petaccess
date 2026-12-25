/**
 * Static / local-first composition root for the Web consumer.
 *
 * This module is the ONLY place that decides which implementation of the public
 * and personal repositories is in use. Views never branch on "am I online": an
 * offline surface that can quietly fall back to a server is not an offline
 * surface, and a server failure that presents cached fiction is worse still.
 */
import {
  StaticPublicRepository,
  type CityDataset,
  type DatasetSource,
  type PlaceRecord,
  type PublicManifest,
  type SearchIndex,
  type SearchReason,
} from "@petaccess/static-data";
import {
  IndexedDbStorage,
  LocalPersonalRepository,
  MemoryStorage,
  type PersonalSnapshot,
  type StorageAdapter,
} from "@petaccess/storage-adapters";

export interface PlaceBundle {
  place: PlaceRecord;
  /** Published imagery only; empty is a normal state, not a missing render. */
  media: CityDataset["media"];
  city: CityDataset;
  zones: CityDataset["zones"];
  rules: CityDataset["rules"];
  reality: CityDataset["reality"];
  facilities: CityDataset["facilities"];
  evidence: CityDataset["evidence"];
  sources: CityDataset["sources"];
  disputes: CityDataset["disputes"];
  operatorStatements: CityDataset["operator_statements"];
}

/**
 * Resolve a bundle-relative path (e.g. "media/x.svg") against the same base the
 * dataset is loaded from, so a sub-path deployment keeps working.
 */
export function datasetFileUrl(path: string): string {
  const base = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/data/`;
  return new URL(path, new URL(base, window.location.href)).href;
}

export interface StaticRuntime {
  manifest: PublicManifest;
  publicRepository: StaticPublicRepository;
  personal: LocalPersonalRepository;
  datasetBase: string;
  storageKind: StorageAdapter["kind"];
  warnings: string[];
}

/** Fetch the published bundle sitting next to the static app (same origin). */
export function createHttpDatasetSource(base: string): DatasetSource {
  const trimmed = base.replace(/\/$/, "");
  const readJson = async <T>(path: string): Promise<T> => {
    const response = await fetch(`${trimmed}/${path}`, { headers: { accept: "application/json" } });
    if (!response.ok) throw new Error(`dataset fetch failed: ${path} (${response.status})`);
    return (await response.json()) as T;
  };
  let manifest: PublicManifest | null = null;
  const cityCache = new Map<string, Promise<CityDataset>>();
  return {
    async readManifest() {
      if (!manifest) manifest = await readJson<PublicManifest>("manifest.json");
      return manifest;
    },
    async readCity(cityId: string) {
      // Every place visit used to refetch eleven files, one after another. Cache
      // the promise per city and fetch in parallel: opening a second place in the
      // same city is then instant, and the first one costs one round trip.
      const cached = cityCache.get(cityId);
      if (cached) return cached;
      const read = <T>(name: string) => readJson<T>(`cities/${cityId}/${name}.json`);
      const pending = Promise.all([
        read<CityDataset["places"]>("places"),
        read<CityDataset["zones"]>("zones"),
        read<CityDataset["rules"]>("rules"),
        read<CityDataset["reality"]>("reality"),
        read<CityDataset["facilities"]>("facilities"),
        read<CityDataset["sources"]>("sources"),
        read<CityDataset["evidence"]>("evidence"),
        read<CityDataset["media"]>("media"),
        read<CityDataset["disputes"]>("disputes"),
        read<CityDataset["operator_statements"]>("operator-statements"),
        read<SearchIndex>("search-index"),
      ]).then(
        ([
          places,
          zones,
          rules,
          reality,
          facilities,
          sources,
          evidence,
          media,
          disputes,
          operator_statements,
          search_index,
        ]) =>
          ({
            city_id: cityId,
            places,
            zones,
            rules,
            reality,
            facilities,
            sources,
            evidence,
            media,
            disputes,
            operator_statements,
            search_index,
          }) satisfies CityDataset,
      );
      cityCache.set(cityId, pending);
      // A failed fetch must not poison the cache for the rest of the session.
      pending.catch(() => cityCache.delete(cityId));
      return pending;
    },
  };
}

function pickStorage(): { adapter: StorageAdapter; warnings: string[] } {
  const warnings: string[] = [];
  if (typeof indexedDB !== "undefined") {
    return { adapter: new IndexedDbStorage(), warnings };
  }
  warnings.push("此环境不支持 IndexedDB，个人数据仅保存在当前页面内存中，刷新即丢失。");
  return { adapter: new MemoryStorage(), warnings };
}

export async function createStaticRuntime(datasetBase: string): Promise<StaticRuntime> {
  const source = createHttpDatasetSource(datasetBase);
  const publicRepository = new StaticPublicRepository(source);
  const manifest = await publicRepository.getManifest();
  if (manifest.publication_status !== "reviewed") {
    // Stated, not hidden: a fixture bundle must announce itself on screen.
    console.warn(
      `[PetAccess] dataset publication_status=${manifest.publication_status}; this is not reviewed public data.`,
    );
  }
  const { adapter, warnings } = pickStorage();
  const personal = new LocalPersonalRepository(adapter);
  await personal.migrate();
  return {
    manifest,
    publicRepository,
    personal,
    datasetBase,
    storageKind: adapter.kind,
    warnings: [
      ...warnings,
      ...(manifest.publication_status === "reviewed"
        ? []
        : ["当前数据集为开发测试夹具（fictional fixture），不代表任何真实场所。"]),
    ],
  };
}

export type RuleBucket = "allowed" | "prohibited" | "conditional";

export interface RuleSummary {
  total: number;
  current: number;
  allowed: number;
  prohibited: number;
  conditional: number;
  zoneScoped: number;
  sources: number;
}

export function summarizeRules(rules: CityDataset["rules"]): RuleSummary {
  const current = rules.filter((rule) => (rule.status ?? "current") === "current");
  const count = (effect: RuleBucket) => current.filter((rule) => rule.effect === effect).length;
  return {
    total: rules.length,
    current: current.length,
    allowed: count("allowed"),
    prohibited: count("prohibited"),
    conditional: count("conditional"),
    zoneScoped: current.filter((rule) => rule.zone_id != null).length,
    sources: new Set(rules.map((rule) => rule.source_id)).size,
  };
}

export interface SearchOutcome {
  places: PlaceRecord[];
  reason: SearchReason;
  /** place_id -> matched_on, so a result found by alias can say so. */
  matchedOn: Record<string, string>;
}

export async function searchCity(
  runtime: StaticRuntime,
  text: string,
  filters: { cityId: string; category?: string | null; administrativeAreaId?: string | null },
): Promise<SearchOutcome> {
  const outcome = await runtime.publicRepository.search({
    text,
    cityId: filters.cityId,
    category: filters.category ?? null,
    administrativeAreaId: filters.administrativeAreaId ?? null,
  });
  const city = await runtime.publicRepository.loadCity(filters.cityId);
  const byId = new Map((city?.places ?? []).map((place) => [place.place_id, place]));
  return {
    places: outcome.hits
      .map((hit) => byId.get(hit.place_id))
      .filter((place): place is PlaceRecord => place != null),
    reason: outcome.reason,
    matchedOn: Object.fromEntries(outcome.hits.map((hit) => [hit.place_id, hit.matched_on])),
  };
}

export async function loadPlaceBundle(
  runtime: StaticRuntime,
  placeId: string,
): Promise<PlaceBundle | null> {
  const found = await runtime.publicRepository.findPlace(placeId);
  if (!found) return null;
  const { place, city } = found;
  const rules = city.rules.filter((rule) => rule.place_id === placeId);
  const reality = city.reality.filter((record) => record.place_id === placeId);
  const media = city.media.filter((item) => item.place_id === placeId);
  const ruleIds = new Set(rules.map((rule) => rule.id));
  const observationIds = new Set(reality.map((record) => record.reality_id));
  // A broken cross-place reference cannot lend authority to this place.
  const evidence = city.evidence.filter(
    (record) =>
      (record.rule_id != null || record.reality_id != null) &&
      (record.rule_id == null || ruleIds.has(record.rule_id)) &&
      (record.reality_id == null || observationIds.has(record.reality_id)),
  );
  const sourceIds = new Set(
    [...rules, ...reality, ...media, ...evidence].map((record) => record.source_id),
  );
  if (place.coordinate_source) sourceIds.add(place.coordinate_source);
  return {
    place,
    city,
    zones: city.zones.filter((zone) => zone.place_id === placeId),
    rules,
    reality,
    facilities: city.facilities.filter((record) => record.place_id === placeId),
    media,
    disputes: (city.disputes ?? []).filter((dispute) => dispute.place_id === placeId),
    operatorStatements: (city.operator_statements ?? []).filter(
      (statement) => statement.place_id === placeId,
    ),
    evidence,
    sources: city.sources.filter((source) => sourceIds.has(source.source_id)),
  };
}

export type { PersonalSnapshot, PublicManifest, CityDataset };
export * from "./evaluate.ts";
