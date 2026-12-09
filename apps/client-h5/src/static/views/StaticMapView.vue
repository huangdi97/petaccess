<script setup lang="ts">
/**
 * Map, without a fake map. The dataset holds coordinates for a minority of places,
 * so a drawn tile would imply coverage we do not have. This page organises places
 * by district, offers one-tap distance when the visitor allows location, and says
 * plainly what is missing.
 */
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { state, runSearch } from "../store";
import { categoryLabel } from "../labels";

const router = useRouter();
const locating = ref(false);
const locationNote = ref<string | null>(null);
const origin = ref<{ lat: number; lng: number } | null>(null);

type Place = (typeof state.searchResults)[number];

/** Transient only: the visitor's position is never stored or sent. */
function distanceKm(from: { lat: number; lng: number }, to: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const dLat = (to.lat - from.lat) * rad;
  const dLng = (to.lng - from.lng) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

function distanceFor(place: Place): number | null {
  if (!origin.value || !place.location) return null;
  return distanceKm(origin.value, place.location);
}

function locate(): void {
  if (!navigator.geolocation) {
    locationNote.value = "这个浏览器不支持定位，可以手动选择城市与区域。";
    return;
  }
  locating.value = true;
  navigator.geolocation.getCurrentPosition(
    (position) => {
      origin.value = { lat: position.coords.latitude, lng: position.coords.longitude };
      locating.value = false;
      locationNote.value = "已按当前位置排序。坐标只用在这一屏，不保存。";
    },
    () => {
      locating.value = false;
      locationNote.value = "没有拿到位置权限，仍可按行政区浏览。";
    },
    { timeout: 8000, maximumAge: 60000 },
  );
}

const groups = computed(() => {
  const byArea = new Map<string, Place[]>();
  for (const place of state.searchResults) {
    const key = place.administrative_area_name ?? "位置未收录";
    byArea.set(key, [...(byArea.get(key) ?? []), place]);
  }
  return [...byArea.entries()]
    .map(([area, places]) => ({
      area,
      places: [...places].sort((a, b) => (distanceFor(a) ?? 1e9) - (distanceFor(b) ?? 1e9)),
    }))
    .sort((a, b) => b.places.length - a.places.length);
});

const withCoordinates = computed(
  () => state.searchResults.filter((place) => place.location).length,
);

onMounted(() => {
  if (state.searchResults.length === 0) void runSearch("", { keepText: true });
});
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>地图</h1>
      <p class="pa-lede">按行政区看已收录场所，需要时再取一次你的位置来算距离。</p>
    </header>

    <div class="pa-actions">
      <button type="button" class="pa-secondary" :disabled="locating" @click="locate">
        {{ locating ? "定位中…" : origin ? "重新定位" : "用我的位置排序" }}
      </button>
      <span class="pa-fine"
        >{{ withCoordinates }} / {{ state.searchResults.length }} 个场所有坐标</span
      >
    </div>
    <p v-if="locationNote" class="pa-fine">{{ locationNote }}</p>

    <section v-for="group in groups" :key="group.area" class="pa-block">
      <h2>{{ group.area }}</h2>
      <ul class="pa-list">
        <li v-for="place in group.places" :key="place.place_id">
          <button type="button" class="pa-row" @click="router.push(`/place/${place.place_id}`)">
            <span class="pa-row-title">{{ place.display_name }}</span>
            <span class="pa-row-meta">
              <span class="pa-chip" :data-category="place.category">{{
                categoryLabel(place.category)
              }}</span>
              <span v-if="distanceFor(place) !== null" class="pa-verdict-chip">
                {{ distanceFor(place) }} km
              </span>
              <span v-else class="pa-fine">无坐标</span>
            </span>
          </button>
        </li>
      </ul>
    </section>

    <p class="pa-fine">
      地图底图尚未接入：这里没有街道与点位，只有行政区与距离。没有坐标的场所不会被画到任何位置。
    </p>
  </section>
</template>
