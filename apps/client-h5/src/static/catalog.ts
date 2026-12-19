import { computed, ref } from "vue";
import { nowIso, type ResultStatus } from "@petaccess/domain-core";
import type { PlaceRecord } from "@petaccess/static-data";
import {
  activePet,
  queryAnimal,
  state,
  runSearch,
  setQueryRole,
  setAnimalChoice,
  setAction,
} from "./store";
import { assessAreas, summarizeAreas, type Listing } from "./listing";

export const currentCity = computed(
  () => state.cities.find((c) => c.city_id === state.cityId)?.display_name ?? "选择城市",
);
export const animalTitle = computed(() => {
  if (state.queryRole === "browse_public_facts") return "全部规则";
  if (state.queryRole === "personal_coexistence_preference") return "普通犬限制";
  if (state.animalChoice === "profile" && activePet.value) return activePet.value.name;
  return state.animalChoice === "cat"
    ? "猫"
    : state.animalChoice === "service_dog"
      ? "服务犬"
      : "普通犬";
});
export const listings = computed(() => {
  const city = state.catalog;
  const index: Record<string, Listing> = {};
  if (!city) return index;
  const animal = queryAnimal.value;
  const time = nowIso();
  for (const place of state.searchResults) {
    const id = place.place_id;
    const areas = animal
      ? assessAreas(
          { place_id: id, animal, intended_action: state.action, date_time: time },
          city.rules.filter((r) => r.place_id === id),
          city.zones.filter((z) => z.place_id === id),
        )
      : [];
    index[id] = summarizeAreas(areas, state.verdictFilter, state.placeStats[id]?.reality ?? 0);
  }
  return index;
});
export const visiblePlaces = computed(() =>
  state.searchResults.filter((p) => {
    const entry = listings.value[p.place_id];
    if (!entry || (state.observedOnly && !entry.observed)) return false;
    return (
      !queryAnimal.value ||
      state.verdictFilter === "all" ||
      entry.sections.some((area) => area.status === state.verdictFilter)
    );
  }),
);
export function queryIntent(intent: "avoid" | "take" | "service" | "record" | "all") {
  state.verdictFilter = "all";
  setAction("enter");
  if (intent === "avoid") {
    setQueryRole("personal_coexistence_preference");
    state.verdictFilter = "RESTRICTED";
  } else if (intent === "take") setAnimalChoice("profile");
  else if (intent === "service") setAnimalChoice("service_dog");
  else setQueryRole("browse_public_facts");
  state.observedOnly = intent === "record";
  void runSearch(state.searchText);
}
export function toggleCategory(value: string | null) {
  state.searchCategory = state.searchCategory === value ? null : value;
  void runSearch(state.searchText);
}
export function filterByStatus(status: ResultStatus | "all") {
  state.verdictFilter = status;
}
export function useSelection() {
  const chosen = ref("");
  const selection = computed(
    () =>
      visiblePlaces.value.find((p) => p.place_id === chosen.value) ??
      visiblePlaces.value[0] ??
      null,
  );
  function select(place: PlaceRecord) {
    chosen.value = place.place_id;
  }
  return { selection, select };
}
