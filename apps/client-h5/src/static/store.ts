/**
 * Static-mode store: navigation and query actions, re-exported with the state
 * core and the personal actions so views keep one import surface.
 *
 * The physical split exists because the repository's engineering gate fails any
 * ts file over 300 lines; it is not a second source of truth.
 */
import type { RuleAction } from "@petaccess/domain-core";
import { loadPlaceBundle, searchCity } from "./runtime.ts";
import { getRuntime, notify, recomputeAnswer, type QueryRole, state } from "./store-state.ts";

export * from "./store-state.ts";
export * from "./store-personal.ts";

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
    const city = await getRuntime().publicRepository.loadCity(state.cityId);
    const scope = state.queryRole === "browse_public_facts" ? null : "ordinary_pet";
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
    state.contextSummary = {};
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
    state.covers = Object.fromEntries(
      (city?.media ?? [])
        .filter((item) => item.role === "cover")
        .map((item) => [item.place_id, item.url]),
    );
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
