<script setup lang="ts">
/** Facilities are listed as flat facts; no ranking, no "nice to have" scoring. */
import type { PlaceBundle } from "../runtime";

defineProps<{
  items: PlaceBundle["facilities"];
  zoneName: (zoneId: string | null) => string;
}>();
const names: Record<string, string> = {
  waste_bin: "宠物废弃物收集箱",
  water_station: "饮水点",
  pet_toilet: "宠物厕所",
};
</script>

<template>
  <ul class="pa-list-plain">
    <li v-for="facility in items" :key="facility.facility_id">
      {{ names[facility.facility_type] ?? facility.facility_type }} ·
      {{ zoneName(facility.zone_id) }}
      <template v-if="!names[facility.facility_type]"> · {{ facility.purpose }}</template>
      <template v-if="facility.notes"> · {{ facility.notes }}</template>
    </li>
  </ul>
</template>

<style scoped src="./PlaceFacilities.css"></style>
