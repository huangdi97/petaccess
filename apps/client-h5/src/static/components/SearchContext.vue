<script setup lang="ts">
/** City and query context: the two choices that change every answer below. */
import { RULE_ACTIONS, type RuleAction } from "@petaccess/domain-core";
import type { QueryRole } from "../store";
import { ROLE_LABELS, actionLabel } from "../labels";

const props = defineProps<{
  cities: { city_id: string; display_name: string; place_count: number }[];
  cityId: string | null;
  queryRole: QueryRole;
  action: RuleAction;
}>();

const emit = defineEmits<{
  city: [cityId: string];
  role: [role: QueryRole];
  action: [action: RuleAction];
}>();

const roles = ["browse_public_facts", "with_animal", "personal_coexistence_preference"] as const;
const actions = RULE_ACTIONS.map((value) => ({ value, label: actionLabel(value) }));
</script>

<template>
  <div class="pa-city-row">
    <label class="pa-field">
      <span>城市</span>
      <select
        :value="props.cityId ?? ''"
        @change="emit('city', ($event.target as HTMLSelectElement).value)"
      >
        <option v-for="city in props.cities" :key="city.city_id" :value="city.city_id">
          {{ city.display_name }}（{{ city.place_count }} 个场所）
        </option>
      </select>
    </label>
  </div>

  <section class="pa-context" aria-label="当前语境">
    <span class="pa-context-label">当前语境</span>
    <select
      :value="props.queryRole"
      aria-label="我的角色"
      @change="emit('role', ($event.target as HTMLSelectElement).value as QueryRole)"
    >
      <option v-for="role in roles" :key="role" :value="role">{{ ROLE_LABELS[role] }}</option>
    </select>
    <select
      :value="props.action"
      aria-label="打算做什么"
      @change="emit('action', ($event.target as HTMLSelectElement).value as RuleAction)"
    >
      <option v-for="entry in actions" :key="entry.value" :value="entry.value">
        {{ entry.label }}
      </option>
    </select>
    <span class="pa-context-note">只影响结论，不改规则。</span>
  </section>
</template>
