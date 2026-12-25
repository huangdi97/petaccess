<script setup lang="ts">
import { computed } from "vue";
import type { PlaceRecord } from "@petaccess/static-data";
import { categoryLabel, matchedOnLabel } from "../labels";
import { visiblePlaces, listings } from "../catalog";
import { state } from "../store";
import ListingBadge from "./ListingBadge.vue";
import ListingPhoto from "./ListingPhoto.vue";
defineProps<{ selected?: string }>();
defineEmits<{ choose: [place: PlaceRecord] }>();
const cards = computed(() =>
  visiblePlaces.value.map((place) => ({
    place,
    entry: listings.value[place.place_id],
    stats: state.placeStats[place.place_id],
  })),
);
</script>
<template>
  <ul class="pa-list results">
    <li v-for="{ place, entry, stats } in cards" :key="place.place_id">
      <button
        type="button"
        class="pa-row result-item"
        :class="{ selected: place.place_id === selected }"
        @click="$emit('choose', place)"
      >
        <span class="thumb"><ListingPhoto :place="place" /></span>
        <span class="summary">
          <strong>{{ place.display_name }}</strong>
          <span class="pa-row-meta"
            ><span class="pa-chip" :data-category="place.category">{{
              categoryLabel(place.category)
            }}</span>
            {{ place.administrative_area_name }} · {{ stats?.rules ?? 0 }} 条规则</span
          >
          <ListingBadge
            v-if="entry.primary"
            :status="entry.primary.status"
            :area="entry.primary.id ? entry.primary.name : ''"
          />
          <small v-else>{{
            entry.observed ? "最近现场 · " + stats.lastObservedAt?.slice(0, 10) : "暂无现场记录"
          }}</small>
          <small
            v-if="state.searchText.trim() && matchedOnLabel(state.searchMatchedOn[place.place_id])"
            class="match-hint"
          >
            {{ matchedOnLabel(state.searchMatchedOn[place.place_id]) }}
          </small>
        </span>
      </button>
    </li>
  </ul>
</template>
<style scoped>
ul.results {
  display: grid;
  gap: 9px;
  margin: 0;
  padding: 0;
  list-style: none;
  align-content: start;
}
ul.results li {
  margin: 0;
  list-style: none;
  border: 0;
}
ul.results .result-item {
  transition:
    background-color 140ms ease-out,
    transform 140ms ease-out;
  display: flex;
  align-items: center;
  gap: 14px;
  text-align: left;
  border: 1px solid var(--line);
  border-radius: 14px;
  background: var(--pa-color-surface);
  padding: 12px;
  width: 100%;
  font: inherit;
  cursor: pointer;
  color: var(--text);
}
ul.results .result-item:active {
  background: var(--pa-color-accent-weak);
  transform: scale(0.99);
}
ul.results .selected,
ul.results .result-item:hover {
  border-color: var(--accent);
  background: var(--pa-color-accent-weak);
}
.thumb {
  width: 84px;
  height: 86px;
  flex: none;
  border-radius: 10px;
  overflow: hidden;
}
.summary {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 4px;
  min-width: 0;
}
strong {
  font-size: 16px;
  line-height: 1.4;
}
ul.results .result-item .pa-row-meta,
small {
  font-size: 13px;
  color: var(--muted);
  white-space: normal;
}
small {
  color: var(--pa-color-category-transit);
}
small.match-hint {
  font-size: 14px;
  color: var(--muted);
}
@media (max-width: 420px) {
  .thumb {
    width: 68px;
    height: 80px;
  }
  ul.results .result-item {
    gap: 10px;
    padding: 10px;
  }
  strong {
    font-size: 15px;
  }
}
</style>
