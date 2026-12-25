/**
 * Static-mode store: navigation and query actions, re-exported with the state
 * core and the personal actions so views keep one import surface.
 *
 * The physical split exists because the repository's engineering gate fails any
 * ts file over 300 lines; it is not a second source of truth.
 */
import type { RuleAction } from "@petaccess/domain-core";
import { loadPlaceBundle, searchCity } from "./runtime.ts";
import {
  getRuntime,
  notify,
  persistQueryPrefs,
  recomputeAnswer,
  type AnimalChoice,
  type QueryRole,
  state,
} from "./store-state.ts";

export * from "./store-state.ts";
export * from "./store-personal.ts";

let searchVersion = 0;
let placeVersion = 0;

export function resetFilters(): void {
  state.searchCategory = null;
  state.searchAreaId = null;
  state.observedOnly = false;
  state.verdictFilter = "all";
}

export async function setCity(cityId: string): Promise<void> {
  if (state.cityId === cityId) return;
  ++placeVersion;
  ++searchVersion;
  resetFilters();
  state.catalog = null;
  state.searchResults = [];
  state.searchMatchedOn = {};
  state.placeAreas = [];
  state.placeStats = {};
  state.covers = {};
  state.placeNames = {};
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
  const version = ++searchVersion;
  const cityId = state.cityId;
  if (!cityId) {
    state.searchResults = [];
    state.searchReason = "city_not_loaded";
    return;
  }
  if (!options.keepText) state.searchText = text;
  state.searching = true;
  try {
    const outcome = await searchCity(getRuntime(), text, {
      cityId,
      category: state.searchCategory,
      administrativeAreaId: state.searchAreaId,
    });
    const city = await getRuntime().publicRepository.loadCity(cityId);
    if (version !== searchVersion || state.cityId !== cityId) return;
    state.catalog = city ?? null;
    state.searchResults = outcome.places;
    state.searchReason = outcome.reason;
    state.searchMatchedOn = outcome.matchedOn;
    state.placeNames = Object.fromEntries(
      (city?.places ?? []).map((place) => [place.place_id, place.display_name]),
    );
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
    // Sorted so the fullest district leads: the card should answer "where is it".
    state.placeAreas = [...areaMap.values()].sort((a, b) => b.count - a.count);
    const stats: Record<string, { rules: number; reality: number; lastObservedAt: string | null }> =
      {};
    for (const rule of city?.rules ?? []) {
      const entry = (stats[rule.place_id] ??= { rules: 0, reality: 0, lastObservedAt: null });
      entry.rules += 1;
    }
    for (const record of city?.reality ?? []) {
      const entry = (stats[record.place_id] ??= { rules: 0, reality: 0, lastObservedAt: null });
      entry.reality += 1;
      if (!entry.lastObservedAt || record.observed_at > entry.lastObservedAt) {
        entry.lastObservedAt = record.observed_at;
      }
    }
    state.placeStats = stats;
    state.covers = Object.fromEntries(
      (city?.media ?? [])
        .filter((item) => item.role === "cover")
        .map((item) => [item.place_id, item.url]),
    );
  } catch (error) {
    if (version !== searchVersion) return;
    state.searchResults = [];
    state.searchReason = "city_not_loaded";
    notify(`搜索失败：${error instanceof Error ? error.message : String(error)}`);
  } finally {
    if (version === searchVersion) state.searching = false;
  }
}

export async function openPlace(placeId: string): Promise<void> {
  const version = ++placeVersion;
  state.bundleLoading = true;
  state.bundle = null;
  state.zoneId = null;
  recomputeAnswer();
  state.bundleError = null;
  try {
    const bundle = await loadPlaceBundle(getRuntime(), placeId);
    if (version !== placeVersion) return;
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
    if (version !== placeVersion) return;
    state.bundleError = error instanceof Error ? error.message : String(error);
  } finally {
    if (version === placeVersion) state.bundleLoading = false;
  }
}

export function setQueryRole(role: QueryRole): void {
  if (state.queryRole !== role) state.verdictFilter = "all";
  state.queryRole = role;
  // The "how I usually look" preference is the durable form of this choice;
  // write it without the toast/recompute that the settings page uses.
  state.preferences = { ...state.preferences, query_role: role };
  void getRuntime().personal.savePreferences(state.preferences);
  recomputeAnswer();
}

export function setAnimalChoice(choice: AnimalChoice): void {
  state.animalChoice = choice;
  persistQueryPrefs();
  setQueryRole("with_animal");
}

export function setAction(action: RuleAction): void {
  state.action = action;
  persistQueryPrefs();
  recomputeAnswer();
}

/** Progressive "how many animals" question; the evaluator consumes max_count. */
export function setQueryCount(count: number): void {
  state.queryCount = count === 1 || count === 2 || count === 3 ? count : 1;
  persistQueryPrefs();
  recomputeAnswer();
}

export function setZone(zoneId: string | null): void {
  state.zoneId = zoneId;
  recomputeAnswer();
}
