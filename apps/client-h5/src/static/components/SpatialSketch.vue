<script setup lang="ts">
/**
 * Abstract spatial sketch — the static channel's spatial anchor.
 *
 * Deliberately NOT a map: no tiles, no provider, no road geometry claimed as
 * real. It draws an urban grid, a water ribbon and a block mass, then marks the
 * place (or says the coordinate is missing). The caption belongs to the caller,
 * because "简化位置示意，非真实地图" must be visible wherever this appears.
 */
import { computed } from "vue";
import type { PlaceLocation } from "@petaccess/static-data";

const props = withDefaults(
  defineProps<{
    location?: PlaceLocation | null;
    label?: string | null;
    variant?: "place" | "city";
    height?: number;
  }>(),
  { location: null, label: null, variant: "place", height: 148 },
);

const hasCoordinate = computed(() => props.location != null);
/** Deterministic jitter from the coordinate, so a place always lands in the same spot. */
const marker = computed(() => {
  if (!props.location) return { x: 50, y: 52 };
  const seed = Math.abs(
    Math.sin(props.location.lat * 12.9898 + props.location.lng * 78.233) * 43758.5453,
  );
  return { x: 26 + (seed % 1) * 48, y: 30 + ((seed * 7) % 1) * 34 };
});
</script>

<template>
  <figure class="sketch" :class="`sketch--${variant}`" :style="{ height: `${height}px` }">
    <svg
      class="sketch__canvas"
      viewBox="0 0 320 148"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect class="sketch__ground" x="0" y="0" width="320" height="148" />
      <path
        class="sketch__water"
        d="M0 108 C 60 96, 96 122, 150 116 C 206 110, 250 88, 320 98 L320 148 L0 148 Z"
      />
      <g class="sketch__blocks">
        <rect x="24" y="24" width="62" height="46" rx="2" />
        <rect x="100" y="18" width="48" height="34" rx="2" />
        <rect x="164" y="30" width="74" height="42" rx="2" />
        <rect x="252" y="22" width="46" height="52" rx="2" />
        <rect x="40" y="82" width="52" height="30" rx="2" />
        <rect x="120" y="70" width="70" height="34" rx="2" />
        <rect x="228" y="72" width="60" height="30" rx="2" />
      </g>
      <g class="sketch__roads">
        <path d="M0 66 H320" />
        <path d="M92 0 V148" />
        <path d="M212 0 V148" />
        <path d="M0 40 H320" />
      </g>
      <g
        v-if="hasCoordinate"
        class="sketch__marker"
        :transform="`translate(${marker.x * 3.2}, ${marker.y * 1.48})`"
      >
        <circle class="sketch__halo" r="15" />
        <circle class="sketch__dot" r="5" />
      </g>
      <g v-else class="sketch__missing">
        <circle cx="160" cy="74" r="15" />
        <text x="160" y="78" text-anchor="middle">?</text>
      </g>
    </svg>
    <figcaption v-if="label" class="sketch__label">
      <span class="sketch__pin" aria-hidden="true" />
      {{ label }}
      <span v-if="!hasCoordinate" class="sketch__warn">未收录坐标</span>
    </figcaption>
  </figure>
</template>

<style scoped src="./SpatialSketch.css"></style>
