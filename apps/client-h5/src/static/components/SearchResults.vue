<script setup lang="ts">
/**
 * Results, empty states and the "did you mean" links. Extracted from the view so
 * the search page stays under the size gate, and because results are their own
 * concern: the view owns the query, this owns the answer list.
 */
import { datasetFileUrl } from "../runtime";
import { categoryLabel } from "../labels";
import type { PlaceRecord } from "@petaccess/static-data";

const props = defineProps<{
  emptyCopy: string;
  hasQuery: boolean;
  results: PlaceRecord[];
  suggestions: { place_id: string; display_name: string }[];
  covers: Record<string, string>;
}>();

const emit = defineEmits<{ open: [placeId: string] }>();
</script>

<template>
  <p v-if="props.emptyCopy" class="pa-empty">{{ props.emptyCopy }}</p>

  <div v-if="props.suggestions.length" class="pa-suggest">
    <p class="pa-fine">是不是要找：</p>
    <button
      v-for="candidate in props.suggestions"
      :key="candidate.place_id"
      type="button"
      class="pa-link"
      @click="emit('open', candidate.place_id)"
    >
      {{ candidate.display_name }}
    </button>
  </div>

  <p v-else-if="!props.hasQuery" class="pa-fine">输入名称查询，或去「场所」浏览。</p>

  <ul v-else class="pa-list">
    <li v-for="place in props.results" :key="place.place_id">
      <button
        type="button"
        class="pa-row"
        :data-category="place.category"
        @click="emit('open', place.place_id)"
      >
        <img
          v-if="props.covers[place.place_id]"
          class="pa-row-thumb"
          :class="`pa-thumb--${place.category}`"
          :src="datasetFileUrl(props.covers[place.place_id])"
          alt=""
          loading="lazy"
        />
        <span class="pa-row-title">{{ place.display_name }}</span>
        <span class="pa-row-meta">
          <span class="pa-chip" :data-category="place.category">{{
            categoryLabel(place.category)
          }}</span>
          <template v-if="place.administrative_area_name">
            · {{ place.administrative_area_name }}</template
          >
        </span>
      </button>
    </li>
  </ul>
</template>

<style scoped src="./SearchResults.css"></style>
