<script setup lang="ts">
/** Facilities are listed as flat facts; no ranking, no "nice to have" scoring. */
import type { PlaceBundle } from "../runtime";

defineProps<{
  items: PlaceBundle["facilities"];
  zoneName: (zoneId: string | null) => string;
}>();
</script>

<template>
  <ul class="pa-list-plain">
    <li v-for="facility in items" :key="facility.facility_id">
      {{ facility.facility_type }} · 用途 {{ facility.purpose }} · 区域
      {{ zoneName(facility.zone_id) }}
      <template v-if="facility.notes"> · {{ facility.notes }}</template>

      <style scoped src="./PlaceFacilities.css"></style>
    </li>
  </ul>
</template>
