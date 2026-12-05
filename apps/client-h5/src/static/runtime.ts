/**
 * Static / local-first composition root for the Web consumer.
 *
 * This module is the ONLY place that decides which implementation of the public
 * and personal repositories is in use. Views never branch on "am I online": an
 * offline surface that can quietly fall back to a server is not an offline
 * surface, and a server failure that presents cached fiction is worse still.
 */
import {
  buildClientAnswer,
  evaluate,
  nowIso,
  type ApplicabilityResult,
  type AnimalInput,
  type ClientAccessAnswer,
  type QueryContext as DomainQueryContext,
  type RuleAction,
  type RuleFacts,
} from "@petaccess/domain-core";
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
  city: CityDataset;
  zones: CityDataset["zones"];
  rules: CityDataset["rules"];
  reality: CityDataset["reality"];
  facilities: CityDataset["facilities"];
  evidence: CityDataset["evidence"];
  sources: CityDataset["sources"];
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
  return {
    async readManifest() {
      if (!manifest) manifest = await readJson<PublicManifest>("manifest.json");
      return manifest;
    },
    async readCity(cityId: string) {
      const read = <T>(name: string) => readJson<T>(`cities/${cityId}/${name}.json`);
      const city = {
        city_id: cityId,
        places: await read<CityDataset["places"]>("places"),
        zones: await read<CityDataset["zones"]>("zones"),
        rules: await read<CityDataset["rules"]>("rules"),
        reality: await read<CityDataset["reality"]>("reality"),
        facilities: await read<CityDataset["facilities"]>("facilities"),
        sources: await read<CityDataset["sources"]>("sources"),
        evidence: await read<CityDataset["evidence"]>("evidence"),
        search_index: await read<SearchIndex>("search-index"),
      } satisfies CityDataset;
      return city;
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

export interface EvaluateOptions {
  animal: AnimalInput | null;
  action: RuleAction;
  zoneId?: string | null;
  declaredRole?: string | null;
  dateTime?: string;
}

export interface EvaluatedPlace {
  result: ApplicabilityResult;
  answer: ClientAccessAnswer;
}

/**
 * Individual judgement for one query context. Returns null when the person has
 * expressed no animal context — a browsing reader gets the published rules, not
 * a verdict invented on their behalf.
 */
export function evaluatePlace(
  bundle: PlaceBundle,
  options: EvaluateOptions,
  dataset: { dataset_version: string; published_at: string } | null,
): EvaluatedPlace | null {
  if (!options.animal) return null;
  const query: DomainQueryContext = {
    animal: options.animal,
    place_id: bundle.place.place_id,
    date_time: options.dateTime ?? nowIso(),
    intended_action: options.action,
    zone_id: options.zoneId ?? null,
    declared_role: options.declaredRole ?? null,
  };
  const result = evaluate(query, bundle.rules);
  const facts: Record<string, RuleFacts> = {};
  for (const source of bundle.sources) {
    for (const rule of bundle.rules) {
      if (rule.source_id !== source.source_id) continue;
      facts[rule.id] = {
        ...facts[rule.id],
        rule_id: rule.id,
        source_id: source.source_id,
        source_type: source.source_type,
        issuer: source.issuer,
        directness: source.directness,
        issuer_verification: source.issuer_verification,
        evidence_strength: source.evidence_strength,
        source_url: source.url,
        rule_layer: rule.rule_layer ?? null,
        mandatory_level: rule.mandatory_level ?? null,
        effective_from: rule.effective_from ?? null,
        effective_to: rule.effective_to ?? null,
        supersedes_rule_id: rule.supersedes_rule_id ?? null,
        source_scope_exact: rule.source_scope_exact ?? null,
      };
    }
  }
  for (const rule of bundle.rules) {
    if (!facts[rule.id]) {
      facts[rule.id] = {
        rule_id: rule.id,
        source_id: rule.source_id,
        effective_from: rule.effective_from ?? null,
      };
    }
  }
  const answer = buildClientAnswer({
    query,
    place: {
      id: bundle.place.place_id,
      canonical_name: bundle.place.display_name,
      place_type: bundle.place.category,
    },
    zone: toZoneFacts(bundle.zones.find((zone) => zone.zone_id === options.zoneId) ?? null),
    result,
    rules: bundle.rules,
    rule_facts: facts,
    dataset,
    now: query.date_time,
  });
  return { result, answer };
}

function toZoneFacts(
  zone: CityDataset["zones"][number] | null,
): { id: string; name: string; zone_type: string } | null {
  if (!zone) return null;
  return { id: zone.zone_id, name: zone.display_name, zone_type: zone.zone_type };
}

export function animalFromPet(pet: {
  species: "dog" | "cat" | "other";
  weight_kg: number | null;
  shoulder_height_cm: number | null;
  service_role: "none" | "in_training" | "working" | "unknown";
}): AnimalInput {
  return {
    species: pet.species,
    service_role: pet.service_role,
    weight_kg: pet.weight_kg,
    shoulder_height_cm: pet.shoulder_height_cm,
    count: 1,
  };
}

export interface SearchOutcome {
  places: PlaceRecord[];
  reason: SearchReason;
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
  };
}

export async function loadPlaceBundle(
  runtime: StaticRuntime,
  placeId: string,
): Promise<PlaceBundle | null> {
  const found = await runtime.publicRepository.findPlace(placeId);
  if (!found) return null;
  const { place, city } = found;
  const ruleIds = new Set(city.rules.map((rule) => rule.id));
  return {
    place,
    city,
    zones: city.zones.filter((zone) => zone.place_id === placeId),
    rules: city.rules.filter((rule) => rule.place_id === placeId),
    reality: city.reality.filter((record) => record.place_id === placeId),
    facilities: city.facilities.filter((record) => record.place_id === placeId),
    evidence: city.evidence.filter(
      (record) =>
        (record.rule_id != null && ruleIds.has(record.rule_id)) ||
        city.reality.some((r) => r.reality_id === record.reality_id && r.place_id === placeId),
    ),
    sources: city.sources,
  };
}

export type { PersonalSnapshot, PublicManifest, CityDataset };
