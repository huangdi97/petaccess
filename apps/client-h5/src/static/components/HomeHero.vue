<script setup lang="ts">
/**
 * The setup under the search box: which city, whose situation, and what kind of
 * place. Extracted so the home view stays inside the size gate.
 */
import type { RuleAction } from "@petaccess/domain-core";
import type { QueryRole } from "../store";
import { CATEGORY_LABELS } from "../labels";
import CityCard from "./CityCard.vue";
import SearchContext from "./SearchContext.vue";

const props = defineProps<{
  cities: { city_id: string; display_name: string; place_count: number }[];
  cityId: string | null;
  queryRole: QueryRole;
  action: RuleAction;
  areas: { id: string; name: string; count: number }[];
  placeCount: number;
  ruleCount: number;
  sourceCount: number;
  isFixture: boolean;
  category: string | null;
}>();

const emit = defineEmits<{
  city: [id: string];
  role: [role: QueryRole];
  action: [action: RuleAction];
  category: [value: string];
}>();

const categories = Object.entries(CATEGORY_LABELS);
</script>

<template>
  <CityCard
    :city-name="
      props.cities.find((city) => city.city_id === props.cityId)?.display_name ?? '未选择城市'
    "
    :place-count="props.placeCount"
    :rule-count="props.ruleCount"
    :source-count="props.sourceCount"
    :areas="props.areas"
    :is-fixture="props.isFixture"
  />

  <SearchContext
    :cities="props.cities"
    :city-id="props.cityId"
    :query-role="props.queryRole"
    :action="props.action"
    @city="emit('city', $event)"
    @role="emit('role', $event)"
    @action="emit('action', $event)"
  />

  <div class="pa-chips" role="group" aria-label="空间类别">
    <button
      v-for="[value, label] in categories"
      :key="value"
      type="button"
      class="pa-chip"
      :class="{ 'is-on': props.category === value }"
      @click="emit('category', value)"
    >
      {{ label }}
    </button>
  </div>
</template>
