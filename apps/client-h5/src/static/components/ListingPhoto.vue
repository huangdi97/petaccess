<script setup lang="ts">
import { ref } from "vue";
import type { PlaceRecord } from "@petaccess/static-data";
import { state } from "../store";
import { datasetFileUrl } from "../runtime";
import { categoryLabel } from "../labels";
import PaIcon from "../../components/ui/PaIcon.vue";
defineProps<{ place: PlaceRecord }>();
const failed = ref("");
</script>
<template>
  <img
    v-if="state.covers[place.place_id] && failed !== place.place_id"
    class="cover"
    :src="datasetFileUrl(state.covers[place.place_id])"
    alt=""
    @error="failed = place.place_id"
  />
  <span v-else class="cover fallback" :data-kind="place.category"
    ><PaIcon :name="place.category === 'park' ? 'map' : 'building'" :size="24" />{{
      categoryLabel(place.category)
    }}</span
  >
</template>
<style scoped>
.cover {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: var(--pa-color-bg-sunken);
}
.fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-direction: column;
  color: var(--pa-color-accent);
  background: var(--pa-color-accent-weak);
  font-weight: 600;
  font-size: 12px;
}
.fallback[data-kind="transit"] {
  color: var(--pa-color-category-transit);
  background: var(--pa-color-category-transit-bg);
}
</style>
