<script setup lang="ts">
/** Facilities are listed as flat facts; no ranking, no "nice to have" scoring. */
import type { PlaceBundle } from "../runtime";

defineProps<{
  items: PlaceBundle["facilities"];
  zoneName: (zoneId: string | null) => string;
}>();
const names: Record<string, string> = {
  waste_bin: "宠物废弃物收集箱",
  waste_station: "宠物废弃物收集点",
  water_station: "饮水点",
  water_bowl: "饮水碗",
  drinking_water: "直饮水点",
  shower: "冲洗点",
  pet_toilet: "宠物厕所",
  pet_playground: "宠物活动场",
  pet_waiting_area: "宠物等候区",
  training_equipment: "训练设施",
  agility_course: "敏捷训练场",
  education_board: "宣教栏",
  signage: "提示牌",
  hand_wash: "洗手点",
  seating: "休息座椅",
  platform: "平台",
  fence: "围栏",
  double_gate: "双道门",
  partition: "分区隔断",
  hiking_trail: "步道",
};
const purposes: Record<string, string> = {
  animal_waste: "宠物废弃物",
  pet_cleaning: "宠物清洁",
  pet_activity: "宠物活动",
  pet_drinking: "宠物饮水",
  pet_walk: "宠物通行",
  pet_rule_notice: "宠物规则告知",
  human_drinking: "供人饮用",
  visitor_notice: "游客告知",
  visitor_education: "游客宣教",
  visitor_rest: "游客休息",
  containment: "区域围护",
};
</script>

<template>
  <ul class="pa-list-plain">
    <li v-for="facility in items" :key="facility.facility_id">
      <strong>{{ names[facility.facility_type] ?? facility.facility_type }}</strong> ·
      {{ zoneName(facility.zone_id) }}
      <template v-if="facility.purpose">
        · {{ purposes[facility.purpose] ?? facility.purpose }}</template
      >
      <p v-if="facility.notes" class="pa-facility-note">{{ facility.notes }}</p>
    </li>
  </ul>
</template>

<style scoped src="./PlaceFacilities.css"></style>
