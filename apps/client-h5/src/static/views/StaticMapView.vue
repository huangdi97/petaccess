<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import type { PlaceRecord } from "@petaccess/static-data";
import { state, runSearch } from "../store";
import { visiblePlaces, listings } from "../catalog";
import { demoMap } from "../demo-map";
import { statuses } from "../listing";
import RestaurantLeads from "../components/RestaurantLeads.vue";
import SearchResults from "../components/SearchResults.vue";
import SearchPreview from "../components/SearchPreview.vue";
import HomeHero from "../components/HomeHero.vue";
import SearchFilters from "../components/SearchFilters.vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import StaticOfflineNotice from "../components/StaticOfflineNotice.vue";
import { mapProvider, type MapHandle, type MapMarkerInput } from "../map-provider";
const chosen = ref<PlaceRecord | null>(null);
/** Real cities only: a fictional city keeps its schematic and never touches a tile. */
const mapEl = ref<HTMLElement | null>(null);
const mapError = ref<string | null>(null);
let mapHandle: MapHandle | null = null;
const mapMarkers = computed<MapMarkerInput[]>(() =>
  visiblePlaces.value
    .filter((place) => place.location)
    .map((place) => ({
      id: place.place_id,
      point: { lat: place.location!.lat, lng: place.location!.lng },
      label: place.display_name,
      tone: tone(place.place_id),
    })),
);
async function mountBasemap(): Promise<void> {
  if (!mapProvider.hasBasemap || !mapEl.value) return;
  try {
    mapHandle = await mapProvider.mount(mapEl.value, mapMarkers.value, (id) => {
      const found = visiblePlaces.value.find((place) => place.place_id === id);
      if (found) chosen.value = found;
    });
  } catch (error) {
    mapError.value = error instanceof Error ? error.message : String(error);
  }
}
watch(mapEl, (el) => {
  if (el) void mountBasemap();
});
onBeforeUnmount(() => mapHandle?.destroy());
const expanded = ref(false);
const filterCount = computed(
  () =>
    [
      state.searchCategory,
      state.searchAreaId,
      state.observedOnly,
      state.verdictFilter !== "all",
    ].filter(Boolean).length,
);
const showDemo = computed(
  () => state.cityId === "demo" && state.manifest?.publication_status === "development_fixture",
);
const markers = computed(() =>
  showDemo.value
    ? demoMap
        .project(state.catalog?.places ?? [])
        .filter((p) => visiblePlaces.value.some((r) => r.place_id === p.place.place_id))
    : [],
);
function tone(id: string) {
  const answer = listings.value[id]?.primary;
  return answer ? statuses[answer.status].tone : "neutral";
}
/** Prototype 03: a verdict legend under the map, same five outcomes as the mini program. */
const legendOrder = ["MATCH", "CONDITIONAL", "RESTRICTED", "UNKNOWN", "CONFLICT"] as const;
const legend = legendOrder.map((key) => ({
  key,
  label: statuses[key].label,
  tone: statuses[key].tone,
}));
watch(visiblePlaces, () => {
  chosen.value = null;
});
function district(id: string) {
  state.searchAreaId = state.searchAreaId === id ? null : id;
  void runSearch(state.searchText);
}
function choose(place: PlaceRecord) {
  chosen.value = place;
}
</script>
<template>
  <section class="atlas" @keydown.esc="chosen = null">
    <StaticOfflineNotice />
    <HomeHero compact /><RestaurantLeads />
    <button
      class="filter-toggle"
      :aria-expanded="expanded"
      aria-controls="map-filters"
      @click="expanded = !expanded"
    >
      <PaIcon name="sliders" :size="18" />{{ expanded ? "收起筛选" : "筛选场所"
      }}{{ filterCount ? " · " + filterCount + " 项" : ""
      }}<span>{{ visiblePlaces.length }} 个结果</span>
    </button>
    <div id="map-filters" :class="{ expanded }"><SearchFilters /></div>
    <div v-if="state.searching" class="skeleton-list" role="status" aria-label="正在读取区域">
      <div v-for="i in 3" :key="i" class="skeleton skeleton--card"></div>
    </div>
    <p v-else-if="!visiblePlaces.length" role="status">
      当前筛选下没有场所，试试切换区域或重置筛选。
    </p>
    <div v-else class="map-grid">
      <div class="map-panel">
        <div v-if="showDemo" class="drawing">
          <p class="caption">虚构城市示意图 · 不可导航</p>
          <button
            v-for="{ place, x, y } in markers"
            :key="place.place_id"
            class="point"
            :class="tone(place.place_id)"
            :style="{ left: x + '%', top: y + '%' }"
            :aria-pressed="place.place_id === chosen?.place_id"
            @click="choose(place)"
          >
            <PaIcon name="location" :size="29" /><span>{{
              place.display_name.replace("（虚构）", "")
            }}</span>
          </button>
          <p class="legend">
            {{ markers.length }} / {{ visiblePlaces.length }} 个场所有点位 ·
            缺坐标的场所仅在列表显示
          </p>
        </div>
        <section v-else class="district">
          <h2>按区域浏览</h2>
          <div
            v-if="mapProvider.hasBasemap"
            ref="mapEl"
            class="map-canvas"
            aria-label="街道地图"
          ></div>
          <p v-if="mapError" role="status">{{ mapError }}</p>
          <p v-else-if="mapProvider.hasBasemap">
            {{ mapMarkers.length }} 个场所有坐标；缺坐标的只在列表显示。
          </p>
          <p v-else>当前城市尚未接入街道地图，按已收录的区域查询。</p>
          <button
            v-for="entry in state.placeAreas"
            :key="entry.id"
            :aria-pressed="entry.id === state.searchAreaId"
            @click="district(entry.id)"
          >
            {{ entry.name }} · {{ entry.count }}
          </button>
        </section>
        <div v-if="visiblePlaces.length" class="map-status-legend" aria-label="结论图例">
          <span v-for="item in legend" :key="item.key" class="legend-chip">
            <i class="legend-dot" :class="item.tone"></i>{{ item.label }}
          </span>
          <RouterLink to="/about" class="legend-help">图例说明</RouterLink>
        </div>
      </div>
      <section class="place-list">
        <h2>全部结果 · {{ visiblePlaces.length }}</h2>
        <SearchResults :selected="chosen?.place_id" @choose="choose" />
      </section>
      <div v-if="chosen" class="map-sheet" role="region" aria-label="已选场所">
        <button class="dismiss" aria-label="关闭预览" @click="chosen = null">
          <PaIcon name="close" :size="18" />
        </button>
        <SearchPreview :place="chosen" sheet />
      </div>
    </div>
  </section>
</template>
<style scoped src="./StaticMapView.css"></style>
