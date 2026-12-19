<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { state } from "../store";
import { categoryLabel } from "../labels";
import { visiblePlaces, listings } from "../catalog";
import ListingPhoto from "./ListingPhoto.vue";
import ListingBadge from "./ListingBadge.vue";
import PaIcon from "../../components/ui/PaIcon.vue";
const router = useRouter();
const cards = computed(() => {
  const unique = new Map<string, (typeof visiblePlaces.value)[number]>();
  const rest = [];
  for (const place of visiblePlaces.value) {
    if (unique.has(place.category)) rest.push(place);
    else unique.set(place.category, place);
  }
  return [...unique.values(), ...rest].slice(0, 4).map((place) => ({
    place,
    stats: state.placeStats[place.place_id],
    access: listings.value[place.place_id],
  }));
});
</script>
<template>
  <div class="gallery">
    <button
      v-for="{ place, stats, access } in cards"
      :key="place.place_id"
      @click="router.push('/place/' + place.place_id)"
    >
      <div class="scene"><ListingPhoto :place="place" /></div>
      <div class="copy">
        <strong>{{ place.display_name }}</strong>
        <span
          >{{ categoryLabel(place.category) }} ·
          {{ place.administrative_area_name || "区域待核" }}</span
        >
        <ListingBadge
          v-if="access.primary"
          :status="access.primary.status"
          :area="access.primary.id ? access.primary.name : ''"
        />
        <small v-else
          ><PaIcon name="document" :size="15" />{{ stats?.rules ?? 0 }} 条规则<span
            v-if="stats?.reality"
          >
            · {{ stats.reality }} 条现场</span
          ></small
        >
      </div>
    </button>
  </div>
</template>
<style scoped>
.gallery {
  display: grid;
  gap: 18px;
  grid-template-columns: repeat(4, minmax(0, 1fr));
}
button {
  color: var(--text);
  border: 1px solid var(--pa-color-border-subtle);
  padding: 0;
  overflow: hidden;
  border-radius: 16px;
  text-align: left;
  background: var(--pa-color-surface);
  box-shadow: var(--pa-city-shadow);
  cursor: pointer;
  font: inherit;
  display: flex;
  flex-direction: column;
}
button:hover {
  border-color: var(--accent);
}
.scene {
  position: relative;
  overflow: hidden;
  flex: none;
  width: 100%;
  aspect-ratio: 1.74;
}
.scene :deep(.cover) {
  position: absolute;
  inset: 0;
}
.copy {
  display: flex;
  flex-direction: column;
  gap: 6px;
  padding: 13px 15px 16px;
  width: 100%;
  flex: 1;
  align-items: flex-start;
}
strong {
  font-size: 17px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.copy > span:not(.status-tag) {
  font-size: 13px;
  color: var(--muted);
}
small {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
  color: var(--accent);
  font-size: 13px;
  margin-top: auto;
}
@media (max-width: 820px) {
  .gallery {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
  }
  .copy {
    padding: 10px;
    gap: 4px;
  }
  strong {
    font-size: 15px;
  }
  .scene {
    aspect-ratio: 1.74;
  }
  .copy > span:not(.status-tag),
  small {
    font-size: 12px;
  }
}
</style>
