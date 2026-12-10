<script setup lang="ts">
/**
 * The results half of the home page: list and preview when there is a query,
 * category cards when there is not.
 */
import SearchResults from "./SearchResults.vue";
import SearchPreview from "./SearchPreview.vue";
import NearbyGrid from "./NearbyGrid.vue";
import type { PlaceRecord } from "@petaccess/static-data";

defineProps<{
  hasQuery: boolean;
  emptyCopy: string;
  results: PlaceRecord[];
  allPlaces: PlaceRecord[];
  suggestions: { place_id: string; display_name: string }[];
  stats: Record<string, { rules: number; reality: number; lastObservedAt: string | null }>;
  counts: Record<string, { applicable: number; conditional: number; prohibited: number }> | null;
  action: string;
}>();

defineEmits<{ open: [string] }>();
</script>

<template>
  <div class="pa-search-pane">
    <SearchResults
      v-if="hasQuery"
      :empty-copy="emptyCopy"
      :has-query="hasQuery"
      :results="results"
      :suggestions="suggestions"
      :stats="stats"
      @open="$emit('open', $event)"
    />
    <NearbyGrid v-else :places="allPlaces" :stats="stats" :counts="counts" :action="action" />
    <SearchPreview
      v-if="hasQuery"
      :place="results[0] ?? null"
      :stats="stats"
      :counts="counts"
      :action="action"
    />
  </div>
</template>
