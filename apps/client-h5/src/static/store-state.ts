/**
 * Reactive state for the static/local-first consumer.
 *
 * One store, one source of truth per concern. Views read state and call actions;
 * they never talk to storage, fetch, or the evaluator directly.
 */
import { computed, reactive } from "vue";
import { RULE_ACTIONS } from "@petaccess/domain-core";
import type { AnimalInput, ClientAccessAnswer, RuleAction } from "@petaccess/domain-core";
import type { CityDataset, PlaceRecord, PublicManifest } from "@petaccess/static-data";
import type {
  ContributionDraft,
  FavoriteRecord,
  LocalSettings,
  PersonalObservation,
  PetProfile,
  RecentHistoryEntry,
  UserPreferences,
} from "@petaccess/storage-adapters";
import { DEFAULT_PREFERENCES } from "@petaccess/storage-adapters";
import type { SearchReason } from "@petaccess/static-data";
import {
  animalFromPet,
  createStaticRuntime,
  evaluatePlace,
  summarizeRules,
  type EvaluatedPlace,
  type PlaceBundle,
  type RuleSummary,
  type StaticRuntime,
} from "./runtime";
import { readQueryPrefs, writeQueryPrefs } from "./query-prefs";

export type QueryRole = "browse_public_facts" | "with_animal" | "personal_coexistence_preference";
export type AnimalChoice = "profile" | "dog" | "cat" | "service_dog";

export interface StaticState {
  ready: boolean;
  booting: boolean;
  fatalError: string | null;
  warnings: string[];
  manifest: PublicManifest | null;
  cities: PublicManifest["supported_cities"];
  cityId: string | null;
  pets: PetProfile[];
  activePetId: string | null;
  preferences: UserPreferences;
  favorites: FavoriteRecord[];
  history: RecentHistoryEntry[];
  observations: PersonalObservation[];
  drafts: ContributionDraft[];
  settings: LocalSettings;
  queryRole: QueryRole;
  animalChoice: AnimalChoice;
  action: RuleAction;
  /** How many animals the query is about; feeds the evaluator's max_count condition. */
  queryCount: number;
  zoneId: string | null;
  searchText: string;
  searchCategory: string | null;
  searchAreaId: string | null;
  searchResults: PlaceRecord[];
  searchReason: SearchReason | null;
  /** Which field matched, per place, so the UI can disambiguate an alias hit. */
  searchMatchedOn: Record<string, string>;
  /** Cover image path per place, as published in the dataset (media/<file>). */
  covers: Record<string, string>;
  /** Public names per place, so local history can render without storing names. */
  placeNames: Record<string, string>;
  /** Administrative areas present in the loaded city, for the search filter. */
  placeAreas: { id: string; name: string; count: number }[];
  catalog: CityDataset | null;
  observedOnly: boolean;
  verdictFilter: "all" | "MATCH" | "CONDITIONAL" | "RESTRICTED" | "UNKNOWN" | "CONFLICT";
  /** Per place: how many published rules and field records, and when it was last seen. */
  placeStats: Record<string, { rules: number; reality: number; lastObservedAt: string | null }>;
  searching: boolean;
  bundle: PlaceBundle | null;
  bundleLoading: boolean;
  bundleError: string | null;
  answer: ClientAccessAnswer | null;
  answerResult: EvaluatedPlace | null;
  storageKind: string;
  lastExport: string | null;
  toast: string | null;
}

export const state = reactive<StaticState>({
  ready: false,
  booting: true,
  fatalError: null,
  warnings: [],
  manifest: null,
  cities: [],
  cityId: null,
  pets: [],
  activePetId: null,
  preferences: { ...DEFAULT_PREFERENCES },
  favorites: [],
  history: [],
  observations: [],
  drafts: [],
  settings: {
    selected_pet_id: null,
    city_id: null,
    dataset_version: null,
    data_last_checked_at: null,
  },
  queryRole: "browse_public_facts",
  animalChoice: "profile",
  action: "enter",
  queryCount: 1,
  zoneId: null,
  searchText: "",
  searchCategory: null,
  searchAreaId: null,
  searchResults: [],
  searchReason: null,
  searchMatchedOn: {},
  covers: {},
  placeNames: {},
  placeAreas: [],
  catalog: null,
  observedOnly: false,
  verdictFilter: "all",
  placeStats: {},
  searching: false,
  bundle: null,
  bundleLoading: false,
  bundleError: null,
  answer: null,
  answerResult: null,
  storageKind: "unknown",
  lastExport: null,
  toast: null,
});

let runtime: StaticRuntime | null = null;

export function getRuntime(): StaticRuntime {
  if (!runtime) throw new Error("static runtime is not booted");
  return runtime;
}

export const activePet = computed<PetProfile | null>(
  () => state.pets.find((pet) => pet.id === state.activePetId) ?? null,
);

/** The animal the individual judgement is asked about, if any. */
export const queryAnimal = computed<AnimalInput | null>(() => {
  if (state.queryRole === "browse_public_facts") return null;
  const choice = state.queryRole === "personal_coexistence_preference" ? "dog" : state.animalChoice;
  if (choice === "profile" && activePet.value)
    return animalFromPet(activePet.value, state.queryCount);
  return {
    species: choice === "cat" ? "cat" : "dog",
    service_role: choice === "service_dog" ? "working" : "none",
    count: state.queryCount,
  };
});

/** Restore the reading context after a reload; validate every stored value. */
export function restoreQueryPrefs(): void {
  const prefs = readQueryPrefs();
  if (prefs.animalChoice && ["profile", "dog", "cat", "service_dog"].includes(prefs.animalChoice))
    state.animalChoice = prefs.animalChoice as AnimalChoice;
  if (prefs.action && (RULE_ACTIONS as readonly string[]).includes(prefs.action))
    state.action = prefs.action as RuleAction;
  if (prefs.count === 1 || prefs.count === 2 || prefs.count === 3) state.queryCount = prefs.count;
}

export function persistQueryPrefs(): void {
  writeQueryPrefs({
    animalChoice: state.animalChoice,
    action: state.action,
    count: state.queryCount,
  });
}

export const ruleSummary = computed<RuleSummary>(() =>
  state.bundle
    ? summarizeRules(state.bundle.rules)
    : {
        total: 0,
        current: 0,
        allowed: 0,
        prohibited: 0,
        conditional: 0,
        zoneScoped: 0,
        sources: 0,
      },
);

export function notify(message: string | null): void {
  state.toast = message;
  if (message)
    window.setTimeout(() => {
      if (state.toast === message) state.toast = null;
    }, 2600);
}

export function randomId(): string {
  const uuid = globalThis.crypto?.randomUUID?.();
  if (uuid) return uuid;
  return "pa-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

const DATASET_BASE = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/data`;

export async function boot(): Promise<void> {
  state.booting = true;
  state.fatalError = null;
  try {
    runtime = await createStaticRuntime(DATASET_BASE);
    const [{ manifest }, snapshot] = await Promise.all([
      runtime.manifest ? Promise.resolve(runtime) : Promise.resolve(runtime),
      runtime.personal.snapshot(),
    ]);
    state.manifest = manifest;
    state.cities = manifest.supported_cities;
    state.warnings = runtime.warnings;
    state.storageKind = runtime.storageKind;
    applySnapshot(snapshot);
    restoreQueryPrefs();
    const preferred =
      snapshot.settings.city_id &&
      manifest.supported_cities.some((city) => city.city_id === snapshot.settings.city_id)
        ? snapshot.settings.city_id
        : (manifest.supported_cities[0]?.city_id ?? null);
    state.cityId = preferred;
    state.settings = {
      ...snapshot.settings,
      city_id: preferred,
      dataset_version: manifest.dataset_version,
    };
    await runtime.personal.saveSettings(state.settings);
    state.ready = true;
  } catch (error) {
    state.fatalError = error instanceof Error ? error.message : String(error);
  } finally {
    state.booting = false;
  }
}

export function applySnapshot(snapshot: {
  pets: PetProfile[];
  preferences: UserPreferences;
  favorites: FavoriteRecord[];
  history: RecentHistoryEntry[];
  observations: PersonalObservation[];
  drafts: ContributionDraft[];
  settings: LocalSettings;
}): void {
  state.pets = snapshot.pets;
  state.preferences = snapshot.preferences;
  state.favorites = snapshot.favorites;
  state.history = snapshot.history;
  state.observations = snapshot.observations;
  state.drafts = snapshot.drafts;
  state.settings = snapshot.settings;
  state.activePetId =
    snapshot.settings.selected_pet_id &&
    snapshot.pets.some((pet) => pet.id === snapshot.settings.selected_pet_id)
      ? snapshot.settings.selected_pet_id
      : (snapshot.pets[0]?.id ?? null);
  state.queryRole = snapshot.preferences.query_role;
}

export function recomputeAnswer(): void {
  if (!state.bundle) {
    state.answer = null;
    state.answerResult = null;
    return;
  }
  const evaluated = evaluatePlace(
    state.bundle,
    {
      animal: queryAnimal.value,
      action: state.action,
      zoneId: state.zoneId,
      declaredRole:
        state.queryRole === "personal_coexistence_preference" ? "coexistence_preference" : null,
    },
    state.manifest
      ? {
          dataset_version: state.manifest.dataset_version,
          published_at: state.manifest.published_at,
        }
      : null,
  );
  state.answerResult = evaluated;
  state.answer = evaluated?.answer ?? null;
}
