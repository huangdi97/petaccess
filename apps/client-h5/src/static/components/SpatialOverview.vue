<script setup lang="ts">
/**
 * Schematic overview of every place that has a coordinate.
 *
 * Not a map: no tiles, no provider, no street geometry. It normalises the
 * published coordinates into a relative plot so a reader can see "these places
 * are near each other", and each dot is numbered to match the list below it.
 * Places without a coordinate are never guessed onto the canvas.
 */
import { computed } from "vue";
import type { PlaceRecord } from "@petaccess/static-data";

const props = withDefaults(
  defineProps<{ places: PlaceRecord[]; selectedId?: string | null; height?: number }>(),
  { selectedId: null, height: 220 },
);
const emit = defineEmits<{ select: [placeId: string] }>();

const plotted = computed(() => props.places.filter((place) => place.location != null));
const unplotted = computed(() => props.places.filter((place) => place.location == null));

const points = computed(() => {
  const located = plotted.value;
  if (located.length === 0) return [];
  const lats = located.map((place) => place.location!.lat);
  const lngs = located.map((place) => place.location!.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);
  // A single point (or an identical row) sits in the middle instead of a corner.
  const spread = (value: number, min: number, max: number) =>
    max - min < 1e-6 ? 0.5 : (value - min) / (max - min);
  return located.map((place, index) => ({
    id: place.place_id,
    index: index + 1,
    name: place.display_name,
    x: 12 + spread(place.location!.lng, minLng, maxLng) * 76,
    y: 16 + (1 - spread(place.location!.lat, minLat, maxLat)) * 58,
  }));
});
</script>

<template>
  <figure class="overview" :style="{ height: `${height}px` }">
    <svg
      class="overview__canvas"
      viewBox="0 0 320 220"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <rect class="overview__ground" x="0" y="0" width="320" height="220" />
      <path
        class="overview__water"
        d="M0 170 C 70 156, 120 186, 180 178 C 240 170, 280 150, 320 158 L320 220 L0 220 Z"
      />
      <g class="overview__blocks">
        <rect x="18" y="22" width="70" height="48" rx="2" />
        <rect x="112" y="30" width="58" height="40" rx="2" />
        <rect x="196" y="24" width="90" height="52" rx="2" />
        <rect x="30" y="96" width="64" height="42" rx="2" />
        <rect x="130" y="104" width="78" height="38" rx="2" />
        <rect x="238" y="100" width="58" height="44" rx="2" />
      </g>
      <g class="overview__roads">
        <path d="M0 86 H320" />
        <path d="M100 0 V220" />
        <path d="M224 0 V220" />
      </g>
      <g
        v-for="point in points"
        :key="point.id"
        class="overview__point"
        :class="{ 'is-selected': point.id === selectedId }"
        :transform="`translate(${point.x * 3.2}, ${point.y * 2.4})`"
        @click="emit('select', point.id)"
      >
        <circle class="overview__halo" r="13" />
        <circle class="overview__dot" r="9" />
        <text class="overview__index" y="3.4">{{ point.index }}</text>
      </g>
      <g v-if="points.length === 0" class="overview__empty">
        <circle cx="160" cy="100" r="18" />
        <text x="160" y="105" text-anchor="middle">?</text>
      </g>
    </svg>
    <figcaption class="overview__note">
      示意视图：点阵只表示相对位置，不是真实地图；无坐标的场所不会出现在图上。
      <template v-if="unplotted.length">（{{ unplotted.length }} 个场所未收录坐标）</template>
    </figcaption>
  </figure>
</template>

<style scoped src="./SpatialOverview.css"></style>
