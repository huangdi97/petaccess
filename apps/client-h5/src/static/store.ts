/**
 * Reactive state for the static/local-first consumer.
 *
 * One store, one source of truth per concern. Views read state and call actions;
 * they never talk to storage, fetch, or the evaluator directly.
 */
import { computed, reactive } from "vue";
import type {
  AnimalInput,
  ClientAccessAnswer,
  RuleAction,
} from "@petaccess/domain-core";
import type { PlaceRecord, PublicManifest } from "@petaccess/static-data";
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
  loadPlaceBundle,
  searchCity,
  summarizeRules,
  type EvaluatedPlace,
  type PlaceBundle,
  type RuleSummary,
  type StaticRuntime,
} from "./runtime";

export type QueryRole = "browse_public_facts" | "with_animal" | "personal_coexistence_preference";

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
  action: RuleAction;
  zoneId: string | null;
  searchText: string;
  searchCategory: string | null;
  searchAreaId: string | null;
  searchResults: PlaceRecord[];
  searchReason: SearchReason | null;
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
  action: "enter",
  zoneId: null,
  searchText: "",
  searchCategory: null,
  searchAreaId: null,
  searchResults: [],
  searchReason: null,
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
  if (state.queryRole === "personal_coexistence_preference") return null;
  const pet = activePet.value;
  if (pet) return animalFromPet(pet);
  return { species: "dog", service_role: "none", count: 1 };
});

export const ruleSummary = computed<RuleSummary>(() =>
  state.bundle ? summarizeRules(state.bundle.rules) : { total: 0, current: 0, allowed: 0, prohibited: 0, conditional: 0, zoneScoped: 0, sources: 0 },
);

export function notify(message: string | null): void {
  state.toast = message;
  if (message) window.setTimeout(() => { if (state.toast === message) state.toast = null; }, 2600);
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
    const [{ manifest }, snapshot] = await Promise.all([runtime.manifest ? Promise.resolve(runtime) : Promise.resolve(runtime), runtime.personal.snapshot()]);
    state.manifest = manifest;
    state.cities = manifest.supported_cities;
    state.warnings = runtime.warnings;
    state.storageKind = runtime.storageKind;
    applySnapshot(snapshot);
    const preferred =
      snapshot.settings.city_id && manifest.supported_cities.some((city) => city.city_id === snapshot.settings.city_id)
        ? snapshot.settings.city_id
        : (manifest.supported_cities[0]?.city_id ?? null);
    state.cityId = preferred;
    state.settings = { ...snapshot.settings, city_id: preferred, dataset_version: manifest.dataset_version };
    await runtime.personal.saveSettings(state.settings);
    if (preferred) await runSearch("", { keepText: true });
    state.ready = true;
  } catch (error) {
    state.fatalError = error instanceof Error ? error.message : String(error);
  } finally {
    state.booting = false;
  }
}

function applySnapshot(snapshot: {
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
    snapshot.settings.selected_pet_id && snapshot.pets.some((pet) => pet.id === snapshot.settings.selected_pet_id)
      ? snapshot.settings.selected_pet_id
      : (snapshot.pets[0]?.id ?? null);
  state.queryRole = snapshot.preferences.query_role;
}

export async function setCity(cityId: string): Promise<void> {
  state.cityId = cityId;
  state.settings = { ...state.settings, city_id: cityId };
  await getRuntime().personal.saveSettings(state.settings);
  state.bundle = null;
  state.answer = null;
  state.answerResult = null;
  state.zoneId = null;
  await runSearch(state.searchText);
}

export async function runSearch(text: string, options: { keepText?: boolean } = {}): Promise<void> {
  if (!state.cityId) {
    state.searchResults = [];
    state.searchReason = "city_not_loaded";
    return;
  }
  if (!options.keepText) state.searchText = text;
  state.searching = true;
  try {
    const outcome = await searchCity(getRuntime(), text, {
      cityId: state.cityId,
      category: state.searchCategory,
      administrativeAreaId: state.searchAreaId,
    });
    state.searchResults = outcome.places;
    state.searchReason = outcome.reason;
  } catch (error) {
    state.searchResults = [];
    state.searchReason = "city_not_loaded";
    notify(`搜索失败：${error instanceof Error ? error.message : String(error)}`);
  } finally {
    state.searching = false;
  }
}

export async function openPlace(placeId: string): Promise<void> {
  state.bundleLoading = true;
  state.bundleError = null;
  try {
    const bundle = await loadPlaceBundle(getRuntime(), placeId);
    if (!bundle) {
      state.bundle = null;
      state.bundleError = "not_in_dataset";
      return;
    }
    state.bundle = bundle;
    state.zoneId = null;
    await getRuntime().personal.recordVisit(placeId, bundle.place.city_id);
    state.history = await getRuntime().personal.listHistory();
    recomputeAnswer();
  } catch (error) {
    state.bundleError = error instanceof Error ? error.message : String(error);
  } finally {
    state.bundleLoading = false;
  }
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
      declaredRole: state.queryRole === "personal_coexistence_preference" ? "coexistence_preference" : null,
    },
    state.manifest ? { dataset_version: state.manifest.dataset_version, published_at: state.manifest.published_at } : null,
  );
  state.answerResult = evaluated;
  state.answer = evaluated?.answer ?? null;
}

export function setQueryRole(role: QueryRole): void {
  state.queryRole = role;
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

export async function setActivePet(petId: string | null): Promise<void> {
  state.activePetId = petId;
  state.settings = { ...state.settings, selected_pet_id: petId };
  await getRuntime().personal.saveSettings(state.settings);
  recomputeAnswer();
}

export async function savePet(pet: PetProfile): Promise<void> {
  await getRuntime().personal.savePet(pet);
  state.pets = await getRuntime().personal.listPets();
  if (!state.activePetId) await setActivePet(pet.id);
  recomputeAnswer();
  notify(state.pets.length === 1 ? "已保存宠物档案（仅本设备）" : "已保存");
}

export async function deletePet(id: string): Promise<void> {
  await getRuntime().personal.deletePet(id);
  state.pets = await getRuntime().personal.listPets();
  if (state.activePetId === id) await setActivePet(state.pets[0]?.id ?? null);
  recomputeAnswer();
  notify("已删除宠物档案");
}

export async function savePreferences(next: UserPreferences): Promise<void> {
  await getRuntime().personal.savePreferences(next);
  state.preferences = next;
  state.queryRole = next.query_role;
  recomputeAnswer();
  notify("偏好已保存在本设备");
}

export async function toggleFavorite(placeId: string): Promise<void> {
  const cityId = state.bundle?.place.city_id ?? state.cityId ?? "";
  const added = await getRuntime().personal.toggleFavorite(placeId, cityId);
  state.favorites = await getRuntime().personal.listFavorites();
  notify(added ? "已收藏" : "已取消收藏");
}

export function isFavorite(placeId: string): boolean {
  return state.favorites.some((favorite) => favorite.place_id === placeId);
}

export async function addObservation(input: {
  placeId?: string;
  factType: string;
  observedAt: string;
  note: string | null;
}): Promise<void> {
  const placeId = input.placeId ?? state.bundle?.place.place_id;
  if (!placeId) throw new Error("请先选择一个场所");
  const observation: PersonalObservation = {
    id: randomId(),
    place_id: placeId,
    city_id: state.bundle?.place.city_id ?? state.cityId ?? "",
    zone_id: state.zoneId,
    fact_type: input.factType,
    observed_at: input.observedAt,
    note: input.note,
    created_at: new Date().toISOString(),
  };
  await getRuntime().personal.saveObservation(observation);
  state.observations = await getRuntime().personal.listObservations();
  notify("已保存为本地观察（未公开）");
}

export async function deleteObservation(id: string): Promise<void> {
  await getRuntime().personal.deleteObservation(id);
  state.observations = await getRuntime().personal.listObservations();
}

export async function addDraft(input: {
  kind: ContributionDraft["kind"];
  fields: ContributionDraft["fields"];
  sourceUrl: string | null;
  observedAt: string | null;
  placeId?: string;
}): Promise<ContributionDraft> {
  const draft: ContributionDraft = {
    id: randomId(),
    kind: input.kind,
    place_id: input.placeId ?? state.bundle?.place.place_id ?? "",
    city_id: state.bundle?.place.city_id ?? state.cityId ?? "",
    fields: input.fields,
    source_url: input.sourceUrl,
    observed_at: input.observedAt,
    state: "SAVED_LOCAL",
    created_at: new Date().toISOString(),
    exported_at: null,
  };
  await getRuntime().personal.saveDraft(draft);
  state.drafts = await getRuntime().personal.listDrafts();
  notify("草稿已保存在本设备，尚未提交给任何人");
  return draft;
}

export async function deleteDraft(id: string): Promise<void> {
  await getRuntime().personal.deleteDraft(id);
  state.drafts = await getRuntime().personal.listDrafts();
}

export function downloadText(filename: string, text: string): void {
  const blob = new Blob([text], { type: "application/json;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export async function exportPersonal(): Promise<void> {
  const text = await getRuntime().personal.exportAll();
  downloadText(`petaccess-personal-${new Date().toISOString().slice(0, 10)}.json`, text);
  state.lastExport = new Date().toISOString();
  notify("已导出本设备个人数据");
}

export async function exportContribution(draftId: string): Promise<void> {
  const { document } = await getRuntime().personal.exportContribution(draftId);
  downloadText(`petaccess-contribution-${draftId.slice(0, 8)}.json`, document);
  state.drafts = await getRuntime().personal.listDrafts();
  notify("已导出贡献草稿（尚未送达维护者）");
}

export async function importPersonal(text: string): Promise<void> {
  await getRuntime().personal.importAll(text);
  applySnapshot(await getRuntime().personal.snapshot());
  notify("导入完成");
}

export async function clearPersonal(): Promise<void> {
  await getRuntime().personal.clearAll();
  applySnapshot(await getRuntime().personal.snapshot());
  state.pets = [];
  state.favorites = [];
  state.observations = [];
  state.drafts = [];
  state.history = [];
  state.activePetId = null;
  notify("已清除本设备个人数据");
}
