<script setup lang="ts">
import { computed } from "vue";
import type { PlaceRecord } from "@petaccess/static-data";
import { useRouter } from "vue-router";
import { state } from "../store";
import { actionLabel } from "../labels";
import { animalTitle, listings } from "../catalog";
import ListingBadge from "./ListingBadge.vue";
import ListingPhoto from "./ListingPhoto.vue";
const props = defineProps<{ place: PlaceRecord; sheet?: boolean }>();
const router = useRouter();
const details = computed(() => listings.value[props.place.place_id]);
const areas = computed(
  () => state.catalog?.zones.filter((z) => z.place_id === props.place.place_id) ?? [],
);
// 「最近核验」= the newest last_verified_at among this place's rules. It is an
// annotation only and never changes the verdict.
const lastVerified = computed(() => {
  const dates = (state.catalog?.rules ?? [])
    .filter((r) => r.place_id === props.place.place_id && r.last_verified_at)
    .map((r) => String(r.last_verified_at))
    .sort();
  return dates.length ? dates[dates.length - 1].slice(0, 10) : "";
});
</script>
<template>
  <aside v-if="details" class="place-peek" :class="{ 'is-sheet': sheet }" aria-label="地点预览">
    <div class="peek-photo"><ListingPhoto :place="place" /></div>
    <div class="peek-body">
      <h2>{{ place.display_name }}</h2>
      <p>
        {{ place.administrative_area_name || "区域待核" }} · {{ place.address || "地址待核实" }}
      </p>
      <h3>{{ animalTitle }} · {{ actionLabel(state.action) }}</h3>
      <div v-if="details.sections.length" class="answers">
        <ListingBadge
          v-for="area in details.sections"
          :key="area.id ?? 'general'"
          :area="area.name"
          :status="area.status"
        />
      </div>
      <p v-else>
        {{ state.placeStats[place.place_id]?.rules ?? 0 }} 条规则 ·
        {{ areas.map((a) => a.display_name).join("、") || "暂未划分区域" }}
      </p>
      <p v-if="details.observed" class="observed">
        最近核验 · {{ lastVerified || "未记录" }}　现场 {{ details.observed }} 条
      </p>
      <button type="button" class="pa-primary" @click="router.push('/place/' + place.place_id)">
        查看场所详情
      </button>
    </div>
  </aside>
</template>
<style scoped>
.place-peek {
  border-radius: 16px;
  background: var(--pa-color-surface);
  overflow: hidden;
  box-shadow: var(--pa-city-shadow);
  border: 1px solid var(--line);
  position: sticky;
  top: 20px;
  align-self: start;
  min-width: 0;
}
.peek-photo {
  height: clamp(160px, 18vw, 250px);
}
.peek-body {
  padding: 20px;
  display: grid;
  gap: 12px;
}
h2,
h3,
p {
  margin: 0;
}
h2 {
  font-size: 23px;
  line-height: 1.35;
}
h3 {
  font-size: 15px;
  border-top: 1px solid var(--line);
  padding-top: 14px;
}
p {
  font-size: 14px;
  color: var(--muted);
}
.observed {
  color: var(--pa-color-category-transit);
}
.answers {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}
button.pa-primary {
  font: inherit;
  min-height: 45px;
  background: var(--accent);
  border: 0;
  border-radius: 12px;
  color: var(--pa-color-text-inverse);
  cursor: pointer;
}
.is-sheet .peek-photo {
  height: 135px;
}
.is-sheet .peek-body {
  padding: 14px 16px;
  gap: 9px;
}
.is-sheet h2 {
  font-size: 18px;
}
.is-sheet h3 {
  padding-top: 8px;
}
</style>
