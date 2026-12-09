/**
 * Application state of the static WeChat consumer.
 *
 * The Mini Program has no server and no login: everything here is either read
 * from the bundled dataset or stored in this device's wx storage. Business logic
 * lives here so pages stay thin — a page that decides a verdict would be a second
 * place where the rules get interpreted.
 */
import { nowIso, type ClientAccessAnswer, type RuleAction } from "@petaccess/domain-core";
import type { PlaceRecord, PublicManifest, SearchReason } from "@petaccess/static-data";
import type {
  ContributionDraft,
  FavoriteRecord,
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
import { randomId } from "./format.ts";

export type QueryRole = "browse_public_facts" | "with_animal";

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
  /** Published-rule counts per place, for the verdict filter. */
  contextSummary: Record<string, { applicable: number; conditional: number; prohibited: number }>;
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
  contextSummary: {},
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
    state.queryRole =
      snapshot.preferences.query_role === "with_animal" ? "with_animal" : "browse_public_facts";
    state.favorites = snapshot.favorites;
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
  state.bundle = null;
  state.bundleError = null;
  state.answer = null;
  const settings = await runtime.personal.getSettings();
  await runtime.personal.saveSettings({
    ...settings,
    city_id: cityId,
    dataset_version: runtime.manifest.dataset_version,
  });
  await search(state.searchText);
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

    // Verdict counts only exist for an animal context, exactly like the web app.
    state.contextSummary = {};
    const scope = state.queryRole === "browse_public_facts" ? null : "ordinary_pet";
    if (city && scope) {
      for (const rule of city.rules) {
        if (rule.animal_scope !== scope || rule.action !== state.action) continue;
        const entry = (state.contextSummary[rule.place_id] ??= {
          applicable: 0,
          conditional: 0,
          prohibited: 0,
        });
        entry.applicable += 1;
        if (rule.effect === "conditional") entry.conditional += 1;
        if (rule.effect === "prohibited") entry.prohibited += 1;
      }
    }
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
export async function exportObservationPackage(observationId: string): Promise<string> {
  if (!runtime) throw new Error("runtime not ready");
  const { document } = await runtime.personal.exportObservation(observationId, []);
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
    state.bundleError = "not_in_dataset";
    return;
  }
  state.bundle = bundle;
  state.zoneId = null;
  state.ruleSummary = summarizeRules(bundle.rules);
  await runtime.personal.recordVisit(placeId, bundle.place.city_id);
  recomputeAnswer();
}

export function recomputeAnswer(): void {
  if (!runtime || !state.bundle) {
    state.answer = null;
    state.answerStatus = null;
    return;
  }
  const pet = state.pets.find((candidate) => candidate.id === state.activePetId) ?? null;
  const animal =
    state.queryRole === "with_animal"
      ? pet
        ? animalFromPet(pet)
        : { species: "dog" as const, service_role: "none" as const, count: 1 }
      : null;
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
  if (petId) state.queryRole = "with_animal";
  recomputeAnswer();
}

export async function setQueryRole(role: QueryRole): Promise<void> {
  if (!runtime) return;
  state.queryRole = role;
  const preferences: UserPreferences = {
    ...state.preferences,
    query_role: role === "with_animal" ? "with_animal" : "browse_public_facts",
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
  state.zoneId = zoneId;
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

export async function addObservation(input: {
  placeId: string;
  factType: string;
  observedAt: string;
  note: string | null;
}): Promise<PersonalObservation> {
  if (!runtime) throw new Error("runtime not ready");
  const observation: PersonalObservation = {
    id: randomId(),
    place_id: input.placeId,
    city_id: state.bundle?.place.city_id ?? state.cityId ?? "",
    zone_id: state.zoneId,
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
  const draft: ContributionDraft = {
    id: randomId(),
    kind: input.kind,
    place_id: input.placeId,
    city_id: state.bundle?.place.city_id ?? state.cityId ?? "",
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

export async function exportContributionDocument(id: string): Promise<string> {
  if (!runtime) throw new Error("runtime not ready");
  const { document } = await runtime.personal.exportContribution(id);
  state.drafts = await runtime.personal.listDrafts();
  return document;
}

export async function exportPersonalDocument(): Promise<string> {
  if (!runtime) throw new Error("runtime not ready");
  return runtime.personal.exportAll();
}

export async function clearPersonalData(): Promise<void> {
  if (!runtime) return;
  await runtime.personal.clearAll();
  const snapshot = await runtime.personal.snapshot();
  state.pets = snapshot.pets;
  state.favorites = snapshot.favorites;
  state.observations = snapshot.observations;
  state.drafts = snapshot.drafts;
  state.activePetId = null;
  state.answer = null;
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
