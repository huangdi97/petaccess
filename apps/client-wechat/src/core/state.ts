/**
 * Application state of the static WeChat consumer.
 *
 * The Mini Program has no server and no login: everything here is either read
 * from the bundled dataset or stored in this device's wx storage. Business logic
 * lives here so pages stay thin — a page that decides a verdict would be a second
 * place where the rules get interpreted.
 */
import {
  evaluate,
  diningGuide,
  nowIso,
  type AnimalInput,
  type ClientAccessAnswer,
  type RuleAction,
} from "@petaccess/domain-core";
import type {
  CityDataset,
  PlaceRecord,
  PublicManifest,
  SearchReason,
} from "@petaccess/static-data";
import type {
  ContributionDraft,
  FavoriteRecord,
  RecentHistoryEntry,
  PersonalObservation,
  PetProfile,
  UserPreferences,
} from "@petaccess/storage-adapters";
import { DEFAULT_PREFERENCES } from "@petaccess/storage-adapters";
import {
  animalFromPet,
  createStaticRuntime,
  evaluatePlace,
  loadPlaceBundle,
  searchCity,
  summarizeRules,
  type EvaluatedPlace,
  type PlaceBundle,
  type RuleSummary,
  type StaticRuntime,
} from "./runtime.ts";
import { FIXTURE_BANNER, type BundledDataset } from "./dataset.ts";
import { randomId, statusLabel, categoryLabel, formatCondition } from "./format.ts";
import { wgs84ToGcj02 } from "./coords.ts";

export type QueryRole = UserPreferences["query_role"];

export interface AppState {
  ready: boolean;
  error: string | null;
  manifest: PublicManifest | null;
  cities: PublicManifest["supported_cities"];
  cityId: string | null;
  fixture: boolean;
  banner: string | null;
  warnings: string[];
  places: PlaceRecord[];
  searchText: string;
  searchAreaId: string | null;
  /** Administrative areas present in the loaded city, for the search filter. */
  placeAreas: { id: string; name: string; count: number }[];
  /** Public names per place, so local records can name a place instead of an id. */
  placeNames: Record<string, string>;
  queryAnimal: "dog" | "cat" | "service_dog" | "profile";
  searchReason: SearchReason | null;
  searching: boolean;
  bundle: PlaceBundle | null;
  bundleError: "not_in_dataset" | null;
  ruleSummary: RuleSummary | null;
  pets: PetProfile[];
  activePetId: string | null;
  queryRole: QueryRole;
  action: RuleAction;
  zoneId: string | null;
  answer: ClientAccessAnswer | null;
  answerStatus: string | null;
  favorites: FavoriteRecord[];
  watches: FavoriteRecord[];
  history: RecentHistoryEntry[];
  observations: PersonalObservation[];
  drafts: ContributionDraft[];
  preferences: UserPreferences;
  storageKind: string;
}

export const EMPTY_SUMMARY: RuleSummary = {
  total: 0,
  current: 0,
  allowed: 0,
  prohibited: 0,
  conditional: 0,
  zoneScoped: 0,
  sources: 0,
};

const state: AppState = {
  ready: false,
  error: null,
  manifest: null,
  cities: [],
  cityId: null,
  fixture: false,
  banner: null,
  warnings: [],
  places: [],
  searchText: "",
  searchAreaId: null,
  placeAreas: [],
  placeNames: {},
  queryAnimal: "profile",
  searchReason: null,
  searching: false,
  bundle: null,
  bundleError: null,
  ruleSummary: null,
  pets: [],
  activePetId: null,
  queryRole: "browse_public_facts",
  action: "enter",
  zoneId: null,
  answer: null,
  answerStatus: null,
  favorites: [],
  watches: [],
  history: [],
  observations: [],
  drafts: [],
  preferences: { ...DEFAULT_PREFERENCES },
  storageKind: "unknown",
};

let runtime: StaticRuntime | null = null;

export function getState(): AppState {
  return state;
}

export function getRuntimeOrNull(): StaticRuntime | null {
  return runtime;
}

export async function boot(
  dataset: BundledDataset,
  storageOverride?: Parameters<typeof createStaticRuntime>[1],
): Promise<void> {
  try {
    runtime = await createStaticRuntime(dataset, storageOverride);
    const snapshot = await runtime.personal.snapshot();
    state.manifest = runtime.manifest;
    state.cities = runtime.manifest.supported_cities;
    state.warnings = runtime.warnings;
    state.fixture = runtime.manifest.publication_status !== "reviewed";
    state.banner =
      runtime.manifest.publication_status === "development_fixture" ? FIXTURE_BANNER : null;
    state.storageKind = runtime.storageKind;
    state.pets = snapshot.pets;
    state.preferences = snapshot.preferences;
    state.queryRole = snapshot.preferences.query_role;
    state.queryAnimal = state.queryRole === "with_animal" ? "profile" : "dog";
    state.searchAreaId = null;
    state.error = null;
    state.bundle = null;
    state.zoneId = null;
    state.action = "enter";
    state.answer = null;
    state.answerStatus = null;
    state.ruleSummary = null;
    state.favorites = snapshot.favorites;
    state.watches = snapshot.watches ?? [];
    state.history = snapshot.history ?? [];
    state.observations = snapshot.observations;
    state.drafts = snapshot.drafts;
    state.activePetId =
      snapshot.settings.selected_pet_id &&
      snapshot.pets.some((pet) => pet.id === snapshot.settings.selected_pet_id)
        ? snapshot.settings.selected_pet_id
        : (snapshot.pets[0]?.id ?? null);
    const preferred =
      snapshot.settings.city_id &&
      state.cities.some((city) => city.city_id === snapshot.settings.city_id)
        ? snapshot.settings.city_id
        : (state.cities[0]?.city_id ?? null);
    state.cityId = preferred;
    state.ready = true;
    await search("");
  } catch (error) {
    state.error = error instanceof Error ? error.message : String(error);
    state.ready = false;
  }
}

export async function selectCity(cityId: string): Promise<void> {
  if (!runtime) return;
  state.cityId = cityId;
  state.searchAreaId = null;
  state.zoneId = null;
  state.bundle = null;
  state.bundleError = null;
  state.answer = null;
  state.answerStatus = null;
  state.ruleSummary = null;
  const settings = await runtime.personal.getSettings();
  await runtime.personal.saveSettings({
    ...settings,
    city_id: cityId,
    dataset_version: runtime.manifest.dataset_version,
  });
  await search("");
}

export async function search(
  text: string,
  options: { areaId?: string | null } = {},
): Promise<void> {
  if (options.areaId !== undefined) state.searchAreaId = options.areaId;
  if (!runtime || !state.cityId) {
    state.places = [];
    state.searchReason = "city_not_loaded";
    return;
  }
  state.searchText = text;
  state.searching = true;
  try {
    const outcome = await searchCity(runtime, text, {
      cityId: state.cityId,
      administrativeAreaId: state.searchAreaId,
    });
    state.places = outcome.places;
    state.searchReason = outcome.reason;

    const city = await runtime.publicRepository.loadCity(state.cityId);
    const areaMap = new Map<string, { id: string; name: string; count: number }>();
    for (const place of city?.places ?? []) {
      if (!place.administrative_area_id || !place.administrative_area_name) continue;
      const entry = areaMap.get(place.administrative_area_id) ?? {
        id: place.administrative_area_id,
        name: place.administrative_area_name,
        count: 0,
      };
      entry.count += 1;
      areaMap.set(place.administrative_area_id, entry);
    }
    state.placeAreas = [...areaMap.values()].sort((a, b) => b.count - a.count);
    state.placeNames = Object.fromEntries(
      (city?.places ?? []).map((place) => [place.place_id, place.display_name]),
    );
  } finally {
    state.searching = false;
  }
}

export async function setSearchArea(areaId: string | null): Promise<void> {
  await search(state.searchText, { areaId });
}

/** Published cover images for a city, keyed by place, as package-relative paths. */
export async function cityCovers(cityId: string): Promise<Record<string, string>> {
  if (!runtime) return {};
  const city = await runtime.publicRepository.loadCity(cityId);
  return Object.fromEntries(
    (city?.media ?? [])
      .filter((item) => item.role === "cover")
      .map((item) => [item.place_id, `/${item.url}`]),
  );
}

/**
 * The contribution package for one device observation. Place-level only: the JSON
 * names the place, never a coordinate, and images are not embedded.
 */
export async function exportObservationPackage(
  observationId: string,
  terms: { version: string; accepted_at: string },
): Promise<string> {
  if (!runtime) throw new Error("runtime not ready");
  const { document } = await runtime.personal.exportObservation(observationId, [], terms);
  return document;
}

export async function openPlace(placeId: string): Promise<void> {
  if (!runtime) return;
  state.bundleError = null;
  const bundle = await loadPlaceBundle(runtime, placeId);
  if (!bundle) {
    state.bundle = null;
    state.ruleSummary = null;
    state.answer = null;
    state.zoneId = null;
    state.answerStatus = null;
    state.bundleError = "not_in_dataset";
    return;
  }
  state.bundle = bundle;
  state.zoneId = null;
  state.ruleSummary = summarizeRules(bundle.rules);
  await runtime.personal.recordVisit(placeId, bundle.place.city_id);
  state.history = await runtime.personal.listHistory();
  recomputeAnswer();
}

export function recomputeAnswer(): void {
  if (!runtime || !state.bundle) {
    state.answer = null;
    state.answerStatus = null;
    return;
  }
  const animal = selectedAnimal();
  const evaluated: EvaluatedPlace | null = evaluatePlace(
    state.bundle,
    { animal, action: state.action, zoneId: state.zoneId, declaredRole: null, dateTime: nowIso() },
    {
      dataset_version: runtime.manifest.dataset_version,
      published_at: runtime.manifest.published_at,
    },
  );
  state.answer = evaluated?.answer ?? null;
  state.answerStatus = evaluated?.result.status ?? null;
}

export async function setActivePet(petId: string | null): Promise<void> {
  if (!runtime) return;
  state.activePetId = petId;
  const settings = await runtime.personal.getSettings();
  await runtime.personal.saveSettings({ ...settings, selected_pet_id: petId });
  state.queryAnimal = "profile";
  if (petId) state.queryRole = "with_animal";
  recomputeAnswer();
}

export async function setQueryRole(role: QueryRole): Promise<void> {
  if (!runtime) return;
  state.queryRole = role;
  state.queryAnimal = role === "with_animal" ? "profile" : "dog";
  const preferences: UserPreferences = {
    ...state.preferences,
    query_role: role,
  };
  state.preferences = preferences;
  await runtime.personal.savePreferences(preferences);
  recomputeAnswer();
}

export function setAction(action: RuleAction): void {
  state.action = action;
  recomputeAnswer();
}

export function setZone(zoneId: string | null): void {
  state.zoneId = state.bundle?.zones.some((zone) => zone.zone_id === zoneId) ? zoneId : null;
  recomputeAnswer();
}

export async function savePet(
  input: Partial<PetProfile> & { name: string; species: PetProfile["species"] },
): Promise<PetProfile> {
  if (!runtime) throw new Error("runtime not ready");
  const existing = state.pets.find((pet) => pet.id === input.id) ?? null;
  const now = nowIso();
  const pet: PetProfile = {
    id: existing?.id ?? input.id ?? randomId(),
    name: input.name,
    species: input.species,
    breed: input.breed ?? existing?.breed ?? null,
    weight_kg: input.weight_kg ?? existing?.weight_kg ?? null,
    shoulder_height_cm: input.shoulder_height_cm ?? existing?.shoulder_height_cm ?? null,
    service_role: input.service_role ?? existing?.service_role ?? "none",
    birthday: input.birthday ?? existing?.birthday ?? null,
    neutered: input.neutered ?? existing?.neutered ?? null,
    handling: input.handling ?? existing?.handling ?? null,
    friendly_with_children:
      input.friendly_with_children ?? existing?.friendly_with_children ?? "unknown",
    friendly_with_dogs: input.friendly_with_dogs ?? existing?.friendly_with_dogs ?? "unknown",
    vaccination_valid_until:
      input.vaccination_valid_until ?? existing?.vaccination_valid_until ?? null,
    vaccination_note: input.vaccination_note ?? existing?.vaccination_note ?? null,
    gear: input.gear ?? existing?.gear ?? [],
    confirmed_by_user: input.confirmed_by_user ?? true,
    notes: input.notes ?? existing?.notes ?? null,
    created_at: existing?.created_at ?? now,
    updated_at: now,
  };
  await runtime.personal.savePet(pet);
  state.pets = await runtime.personal.listPets();
  if (!state.activePetId) await setActivePet(pet.id);
  recomputeAnswer();
  return pet;
}

export async function deletePet(id: string): Promise<void> {
  if (!runtime) return;
  await runtime.personal.deletePet(id);
  state.pets = await runtime.personal.listPets();
  if (state.activePetId === id) await setActivePet(state.pets[0]?.id ?? null);
  recomputeAnswer();
}

export async function toggleFavorite(placeId: string): Promise<boolean> {
  if (!runtime) throw new Error("runtime not ready");
  const cityId = state.bundle?.place.city_id ?? state.cityId ?? "";
  const added = await runtime.personal.toggleFavorite(placeId, cityId);
  state.favorites = await runtime.personal.listFavorites();
  return added;
}

export function isFavorite(placeId: string): boolean {
  return state.favorites.some((favorite) => favorite.place_id === placeId);
}

export async function toggleWatch(placeId: string): Promise<boolean> {
  if (!runtime) throw new Error("runtime not ready");
  const cityId = state.bundle?.place.city_id ?? state.cityId ?? "";
  const added = await runtime.personal.toggleWatch(placeId, cityId);
  state.watches = await runtime.personal.listWatches();
  return added;
}

export function isWatched(placeId: string): boolean {
  return state.watches.some((watch) => watch.place_id === placeId);
}

export async function addObservation(input: {
  placeId: string;
  factType: string;
  observedAt: string;
  note: string | null;
}): Promise<PersonalObservation> {
  if (!runtime) throw new Error("runtime not ready");
  const found = await runtime.publicRepository.findPlace(input.placeId);
  if (!found) throw new Error("请选择当前数据包中的场所");
  const observation: PersonalObservation = {
    id: randomId(),
    place_id: input.placeId,
    city_id: found.place.city_id,
    zone_id: state.bundle?.place.place_id === input.placeId ? state.zoneId : null,
    fact_type: input.factType,
    observed_at: input.observedAt,
    note: input.note,
    created_at: nowIso(),
  };
  await runtime.personal.saveObservation(observation);
  state.observations = await runtime.personal.listObservations();
  return observation;
}

export async function deleteObservation(id: string): Promise<void> {
  if (!runtime) return;
  await runtime.personal.deleteObservation(id);
  state.observations = await runtime.personal.listObservations();
}

export async function addDraft(input: {
  kind: ContributionDraft["kind"];
  placeId: string;
  fields: ContributionDraft["fields"];
  sourceUrl: string | null;
  observedAt: string | null;
}): Promise<ContributionDraft> {
  if (!runtime) throw new Error("runtime not ready");
  const found = await runtime.publicRepository.findPlace(input.placeId);
  if (!found) throw new Error("请选择当前数据包中的场所");
  const draft: ContributionDraft = {
    id: randomId(),
    kind: input.kind,
    place_id: input.placeId,
    city_id: found.place.city_id,
    fields: input.fields,
    source_url: input.sourceUrl,
    observed_at: input.observedAt,
    state: "SAVED_LOCAL",
    created_at: nowIso(),
    exported_at: null,
  };
  await runtime.personal.saveDraft(draft);
  state.drafts = await runtime.personal.listDrafts();
  return draft;
}

export async function deleteDraft(id: string): Promise<void> {
  if (!runtime) return;
  await runtime.personal.deleteDraft(id);
  state.drafts = await runtime.personal.listDrafts();
}

export async function exportContributionDocument(
  id: string,
  terms?: { version: string; accepted_at: string },
): Promise<string> {
  if (!runtime) throw new Error("runtime not ready");
  const { document } = await runtime.personal.exportContribution(id, terms);
  state.drafts = await runtime.personal.listDrafts();
  return document;
}

export async function exportPersonalDocument(): Promise<string> {
  if (!runtime) throw new Error("runtime not ready");
  return runtime.personal.exportAll();
}

export async function importPersonal(
  raw: string,
): Promise<{ imported: number; replaced: boolean }> {
  if (!runtime) throw new Error("runtime not ready");
  const result = await runtime.personal.importAll(raw);
  const snapshot = await runtime.personal.snapshot();
  state.pets = snapshot.pets;
  state.favorites = snapshot.favorites;
  state.watches = snapshot.watches ?? [];
  state.history = snapshot.history ?? [];
  state.observations = snapshot.observations;
  state.drafts = snapshot.drafts;
  state.preferences = snapshot.preferences;
  if (state.activePetId && !state.pets.some((pet) => pet.id === state.activePetId)) {
    state.activePetId = state.pets[0]?.id ?? null;
  }
  recomputeAnswer();
  return result;
}

export async function clearPersonalData(): Promise<void> {
  if (!runtime) return;
  await runtime.personal.clearAll();
  const snapshot = await runtime.personal.snapshot();
  state.pets = snapshot.pets;
  state.favorites = snapshot.favorites;
  state.watches = snapshot.watches ?? [];
  state.history = snapshot.history ?? [];
  state.observations = snapshot.observations;
  state.drafts = snapshot.drafts;
  state.activePetId = null;
  state.preferences = snapshot.preferences;
  state.queryRole = snapshot.preferences.query_role;
  state.queryAnimal = "dog";
  state.zoneId = null;
  state.action = "enter";
  recomputeAnswer();
}

export function datasetInfo(): {
  version: string | null;
  publishedAt: string | null;
  status: string | null;
  coverage: PublicManifest["coverage_statistics"] | null;
} {
  return {
    version: state.manifest?.dataset_version ?? null,
    publishedAt: state.manifest?.published_at ?? null,
    status: state.manifest?.publication_status ?? null,
    coverage: state.manifest?.coverage_statistics ?? null,
  };
}

function selectedAnimal(): AnimalInput | null {
  if (state.queryRole === "browse_public_facts") return null;
  if (state.queryAnimal === "profile" && state.queryRole === "with_animal") {
    const pet = state.pets.find((item) => item.id === state.activePetId);
    if (pet) return animalFromPet(pet);
  }
  return {
    species: state.queryAnimal === "cat" ? "cat" : "dog",
    service_role: state.queryAnimal === "service_dog" ? "working" : "none",
    count: 1,
  };
}

export function queryAnimals() {
  const choices: { value: AppState["queryAnimal"]; label: string }[] = [
    { value: "dog", label: "犬" },
    { value: "cat", label: "猫" },
  ];
  if (state.queryRole === "with_animal") {
    choices.push({ value: "service_dog", label: "服务犬（工作中）" });
    const pet = state.pets.find((item) => item.id === state.activePetId);
    if (pet) choices.push({ value: "profile", label: pet.name });
  }
  return choices;
}

export function setQueryAnimal(value: AppState["queryAnimal"]): void {
  if (!queryAnimals().some((choice) => choice.value === value)) return;
  state.queryAnimal = value;
  recomputeAnswer();
}

// Each zone is its own question. Counting raw rules would mislabel a conflict or
// a missing measurement as permission, and mix ordinary pets with service dogs.
export function diningRows(bundle: Pick<PlaceBundle, "place" | "zones" | "rules">) {
  return bundle.place.category === "restaurant"
    ? diningGuide(selectedAnimal(), bundle.place.place_id, bundle.zones, bundle.rules, nowIso())
    : [];
}

export function zoneAnswers(bundle: Pick<PlaceBundle, "place" | "zones" | "rules">) {
  const animal = selectedAnimal();
  if (!animal) return [];
  const date = nowIso();
  const zones = [{ zone_id: null, display_name: "场所通则" }, ...bundle.zones];
  return zones.map((zone) => {
    const result = evaluate(
      {
        place_id: bundle.place.place_id,
        animal,
        date_time: date,
        zone_id: zone.zone_id,
        intended_action: state.action,
      },
      bundle.rules,
    );
    const matched = bundle.rules.filter((rule) => result.matched_rules.includes(rule.id));
    return {
      id: zone.zone_id ?? "",
      name: zone.display_name,
      status: result.status,
      label: statusLabel(result.status),
      conditions: matched
        .flatMap((rule) => (rule.conditions ?? []).map(formatCondition))
        .join(" · "),
      sourceIds: matched.map((rule) => rule.source_id),
      verified:
        matched.length && matched.every((rule) => rule.last_verified_at)
          ? matched
              .map((rule) => rule.last_verified_at!)
              .sort()[0]
              .slice(0, 10)
          : "待核实",
    };
  });
}

/** 全市最近的现场记录（探索页「全部记录」用）。 */
export async function recentRecords(limit = 6) {
  if (!runtime || !state.cityId) return [];
  const city = await runtime.publicRepository.loadCity(state.cityId);
  if (!city) return [];
  const names = new Map(city.places.map((place) => [place.place_id, place.display_name]));
  return [...city.reality]
    .sort((a, b) => (a.observed_at < b.observed_at ? 1 : -1))
    .slice(0, limit)
    .map((record) => ({
      id: record.reality_id,
      placeId: record.place_id,
      place: names.get(record.place_id) || "未知场所",
      date: record.observed_at.slice(0, 10),
      summary: record.summary,
    }));
}

export async function discoveryRows(allCity = false) {
  if (!runtime || !state.cityId) return [];
  const city = await runtime.publicRepository.loadCity(state.cityId);
  if (!city) return [];
  return (allCity ? city.places : state.places).map((place) => directoryRow(city, place));
}

/** 没有实拍照片时卡片与头图用的分类占位图（打包在 miniprogram/placeholders/）。 */
export function placeholderFor(category: string | null | undefined): string {
  const raw = String(category ?? "").toLowerCase();
  const map: Record<string, string> = {
    cafe: "restaurant",
    coffee: "restaurant",
    dining: "restaurant",
    metro: "transit",
    bus: "transit",
    station: "transit",
  };
  const key = map[raw] ?? raw;
  const known = ["park", "restaurant", "mall", "transit"].includes(key) ? key : "park";
  return `/placeholders/${known}.png`;
}

function directoryRow(city: CityDataset, place: PlaceRecord) {
  const id = place.place_id;
  const rules = city.rules.filter((rule) => rule.place_id === id);
  const zones = city.zones.filter((zone) => zone.place_id === id);
  const cover = city.media?.find(
    (item) => item.place_id === id && item.role === "cover" && item.media_type === "image",
  );
  const rows = zoneAnswers({ place, zones, rules });
  const answers = rows.filter((row) => row.id || row.status !== "UNKNOWN" || !zones.length);
  const latest = city.reality
    .filter((item) => item.place_id === id)
    .map((item) => item.observed_at)
    .sort()
    .pop();
  return {
    id,
    name: place.display_name,
    area: place.administrative_area_name || "区域待核实",
    category: categoryLabel(place.category),
    categoryKey: place.category,
    updated: place.updated_at ? place.updated_at.slice(0, 10) : null,
    answers,
    cover: cover ? "/" + cover.url : null,
    placeholder: placeholderFor(place.category),
    latitude: place.location ? wgs84ToGcj02(place.location).lat : null,
    longitude: place.location ? wgs84ToGcj02(place.location).lng : null,
    facts: rules.filter((rule) => (rule.status ?? "current") === "current").length,
    latest: latest?.slice(0, 10) ?? null,
  };
}
