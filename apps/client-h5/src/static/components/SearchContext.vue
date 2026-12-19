<script setup lang="ts">
import { RULE_ACTIONS, type RuleAction } from "@petaccess/domain-core";
import {
  activePet,
  state,
  setQueryRole,
  setAction,
  setAnimalChoice,
  type AnimalChoice,
  type QueryRole,
} from "../store";
import { actionLabel } from "../labels";
</script>
<template>
  <div class="query-fields">
    <label
      >查询方式
      <select
        :value="state.queryRole"
        @change="setQueryRole(($event.target as HTMLSelectElement).value as QueryRole)"
      >
        <option value="browse_public_facts">浏览全部规则</option>
        <option value="personal_coexistence_preference">希望避开普通犬</option>
        <option value="with_animal">携动物出行</option>
      </select>
    </label>
    <label v-if="state.queryRole === 'with_animal'"
      >动物
      <select
        :value="state.animalChoice"
        @change="setAnimalChoice(($event.target as HTMLSelectElement).value as AnimalChoice)"
      >
        <option value="profile">{{ activePet?.name ?? "默认（普通犬）" }}</option>
        <option value="dog">普通犬</option>
        <option value="cat">猫</option>
        <option value="service_dog">服务犬</option>
      </select></label
    >
    <label
      >行为
      <select
        :value="state.action"
        @change="setAction(($event.target as HTMLSelectElement).value as RuleAction)"
      >
        <option v-for="action in RULE_ACTIONS" :key="action" :value="action">
          {{ actionLabel(action) }}
        </option>
      </select></label
    >
  </div>
</template>
<style scoped>
.query-fields {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  padding: 0 16px 14px;
}
label {
  flex: 1;
  min-width: 125px;
  display: grid;
  gap: 4px;
  font-size: 13px;
  color: var(--muted);
}
select {
  width: 100%;
  border: 1px solid var(--line);
  background: var(--pa-color-bg-surface);
  color: var(--text);
  border-radius: 9px;
  padding: 0 6px;
  min-height: 44px;
  font-size: 14px;
}
</style>
