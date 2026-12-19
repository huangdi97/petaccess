/**
 * Static / local-first runtime for the WeChat Mini Program consumer.
 *
 * This is the Vue-free twin of apps/client-h5/src/static/runtime.ts with two
 * platform changes, and only these two:
 * - storage is WechatStorage(globalThis.wx) instead of IndexedDB;
 * - the dataset arrives as a required bundle instead of HTTP.
 * Everything else (evaluation, answers, search, place bundles) is the same
 * contract so the two clients cannot drift apart.
 */
import {
  buildClientAnswer,
  evaluate,
  nowIso,
  type AnimalInput,
  type ApplicabilityResult,
  type ClientAccessAnswer,
  type QueryContext,
  type RuleAction,
  type RuleFacts,
} from "@petaccess/domain-core";
import {
  StaticPublicRepository,
  type CityDataset,
  type PlaceRecord,
  type PublicManifest,
  type SearchReason,
} from "@petaccess/static-data";
import {
  LocalPersonalRepository,
  WechatStorage,
  type StorageAdapter,
  type WechatStorageApi,
} from "@petaccess/storage-adapters";
import { createDatasetSource, datasetWarnings, type BundledDataset } from "./dataset.ts";

export interface PlaceBundle {
  place: PlaceRecord;
  city: CityDataset;
  zones: CityDataset["zones"];
  rules: CityDataset["rules"];
  reality: CityDataset["reality"];
  operatorStatements: CityDataset["operator_statements"];
  facilities: CityDataset["facilities"];
  disputes: CityDataset["disputes"];
  media: CityDataset["media"];
  evidence: CityDataset["evidence"];
  sources: CityDataset["sources"];
}

export interface StaticRuntime {
  manifest: PublicManifest;
  publicRepository: StaticPublicRepository;
  personal: LocalPersonalRepository;
  storageKind: StorageAdapter["kind"];
  warnings: string[];
}

/**
 * Fail closed: no wx storage means no personal data layer, not a silent
 * in-memory downgrade the user was never told about.
 */
export function wechatStorageFromGlobal(): StorageAdapter {
  const wxApi = (globalThis as { wx?: WechatStorageApi }).wx;
  if (
    !wxApi ||
    typeof wxApi.getStorageSync !== "function" ||
    typeof wxApi.setStorageSync !== "function"
  ) {
    throw new Error("微信本地存储（wx）不可用，个人数据层无法启动。");
  }
  return new WechatStorage(wxApi);
}

export async function createStaticRuntime(
  dataset: BundledDataset,
  storage?: StorageAdapter,
): Promise<StaticRuntime> {
  const publicRepository = new StaticPublicRepository(createDatasetSource(dataset));
  const manifest = await publicRepository.getManifest();
  const adapter = storage ?? wechatStorageFromGlobal();
  const personal = new LocalPersonalRepository(adapter);
  await personal.migrate();
  return {
    manifest,
    publicRepository,
    personal,
    storageKind: adapter.kind,
    warnings: datasetWarnings(manifest),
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
 * expressed no animal context — a browsing reader gets the published rules,
 * not a verdict invented on their behalf.
 */
export function evaluatePlace(
  bundle: PlaceBundle,
  options: EvaluateOptions,
  dataset: { dataset_version: string; published_at: string } | null,
): EvaluatedPlace | null {
  if (!options.animal) return null;
  const query: QueryContext = {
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

/** The domain answer model speaks {id,name}; the dataset speaks {zone_id,display_name}. */
function toZoneFacts(
  zone: { zone_id: string; display_name: string; zone_type: string } | null,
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

/**
 * Loads one place with everything published about it. A shared place_id that
 * is missing (or tombstoned) yields null; redirect entries are followed first
 * so a renamed place still resolves inside the same bundle.
 */
export async function loadPlaceBundle(
  runtime: StaticRuntime,
  placeId: string,
): Promise<PlaceBundle | null> {
  const manifest = await runtime.publicRepository.getManifest();
  let found = await runtime.publicRepository.findPlace(placeId);
  if (!found) {
    const redirected = manifest.redirects[placeId];
    if (redirected) found = await runtime.publicRepository.findPlace(redirected);
  }
  if (!found) return null;
  const { place, city } = found;
  const id = place.place_id;
  const rules = city.rules.filter((rule) => rule.place_id === id);
  const reality = city.reality.filter((record) => record.place_id === id);
  const media = (city.media ?? []).filter((item) => item.place_id === id);
  const ruleIds = new Set(rules.map((rule) => rule.id));
  const observations = new Set(reality.map((record) => record.reality_id));
  const evidence = city.evidence.filter(
    (record) =>
      (record.rule_id != null && ruleIds.has(record.rule_id)) ||
      (record.reality_id != null && observations.has(record.reality_id)),
  );
  const sources = new Set(
    [...rules, ...reality, ...media, ...evidence].map((item) => item.source_id),
  );
  return {
    place,
    city,
    rules,
    reality,
    evidence,
    media,
    zones: city.zones.filter((zone) => zone.place_id === id),
    disputes: (city.disputes ?? []).filter((item) => item.place_id === id),
    operatorStatements: (city.operator_statements ?? []).filter(
      (statement) => statement.place_id === id,
    ),
    facilities: city.facilities.filter((record) => record.place_id === id),
    sources: city.sources.filter((item) => sources.has(item.source_id)),
  };
}
