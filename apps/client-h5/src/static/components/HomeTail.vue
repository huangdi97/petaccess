<script setup lang="ts">
/** The lower half of the home page: filters, then history and coverage. */
import SearchFilters, { type AreaOption } from "./SearchFilters.vue";
import DiscoveryTail from "./DiscoveryTail.vue";

defineProps<{
  areas: AreaOption[];
  areaId: string | null;
  conclusion: "all" | "allowed" | "conditional" | "prohibited";
  canFilter: boolean;
  history: { place_id: string; visited_at: string }[];
  placeNames: Record<string, string>;
  coverage: {
    cities: number;
    places: number;
    rules: number;
    reality_records: number;
    sources: number;
  } | null;
  datasetVersion: string | undefined;
  isFixture: boolean;
}>();

defineEmits<{
  area: [string];
  conclusion: ["all" | "allowed" | "conditional" | "prohibited"];
  open: [string];
}>();
</script>

<template>
  <SearchFilters
    :areas="areas"
    :area-id="areaId"
    :conclusion="conclusion"
    :can-filter-by-conclusion="canFilter"
    @area="$emit('area', $event)"
    @conclusion="$emit('conclusion', $event)"
  />

  <DiscoveryTail
    :history="history"
    :place-names="placeNames"
    :coverage="coverage"
    :dataset-version="datasetVersion"
    :is-fixture="isFixture"
    @open="$emit('open', $event)"
  />
</template>
