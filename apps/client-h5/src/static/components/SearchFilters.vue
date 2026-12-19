<script setup lang="ts">
import { computed } from "vue";
import { CATEGORY_LABELS } from "../labels";
import { state, runSearch, queryAnimal, resetFilters } from "../store";
import { statuses } from "../listing";
import { toggleCategory, filterByStatus } from "../catalog";
defineProps<{ brief?: boolean }>();
const categories = computed(() =>
  Object.entries(CATEGORY_LABELS).filter(
    ([key]) =>
      state.catalog?.places.some((p) => p.category === key) || state.searchCategory === key,
  ),
);
function area(id: string) {
  state.searchAreaId = id || null;
  void runSearch(state.searchText);
}
function clear() {
  resetFilters();
  void runSearch("");
}
</script>
<template>
  <div class="filter-line">
    <div class="kind-choices">
      <button :aria-pressed="!state.searchCategory" @click="toggleCategory(null)">全部</button>
      <button
        v-for="[value, label] in categories"
        :key="value"
        :aria-pressed="state.searchCategory === value"
        @click="toggleCategory(String(value))"
      >
        {{ label }}
      </button>
    </div>
    <div v-if="!brief" class="scope-filters">
      <select
        aria-label="行政区"
        :value="state.searchAreaId ?? ''"
        @change="area(($event.target as HTMLSelectElement).value)"
      >
        <option value="">全部区域</option>
        <option v-for="entry in state.placeAreas" :key="entry.id" :value="entry.id">
          {{ entry.name }} · {{ entry.count }}
        </option>
      </select>
      <button :aria-pressed="state.observedOnly" @click="state.observedOnly = !state.observedOnly">
        有现场记录
      </button>
      <button
        v-if="
          state.searchAreaId ||
          state.searchText ||
          state.searchCategory ||
          state.verdictFilter !== 'all' ||
          state.observedOnly
        "
        class="reset"
        @click="clear"
      >
        重置
      </button>
    </div>
  </div>
  <div v-if="queryAnimal" class="scope-options" role="group" aria-label="按区域结论筛选">
    <button :aria-pressed="state.verdictFilter === 'all'" @click="filterByStatus('all')">
      全部结论
    </button>
    <button
      v-for="(status, key) in statuses"
      :key="key"
      :aria-pressed="state.verdictFilter === key"
      @click="filterByStatus(key)"
    >
      {{ status.label }}
    </button>
  </div>
  <p v-if="state.queryRole === 'personal_coexistence_preference'" class="avoid-hint">
    按普通犬规则筛选。限制仅适用于标注区域，不能保证现场没有动物。服务犬请单独查询。
  </p>
</template>
<style scoped>
.filter-line,
.kind-choices,
.scope-options,
.scope-filters {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.filter-line {
  justify-content: space-between;
  gap: 12px;
  margin: 18px 0;
}
.scope-options {
  margin: 12px 0;
  max-width: 100%;
}
.scope-filters {
  min-width: 0;
  flex: 0 1 auto;
  width: fit-content;
}
.scope-filters select {
  width: auto;
}
.kind-choices {
  max-width: 100%;
}
button,
select {
  font: inherit;
  font-size: 14px;
  white-space: nowrap;
  border: 1px solid var(--line);
  color: var(--text);
  background: var(--pa-color-surface);
  padding: 7px 13px;
  min-height: 39px;
  cursor: pointer;
  border-radius: 20px;
}
select {
  max-width: 190px;
}
button[aria-pressed="true"] {
  color: var(--pa-color-text-inverse);
  background: var(--accent);
  border-color: var(--accent);
}
button:hover {
  border-color: var(--accent);
}
.reset {
  background: none;
  color: var(--accent);
  border: 0;
  padding-inline: 4px;
}
.avoid-hint {
  margin: 8px 0;
  line-height: 1.6;
  font-size: 14px;
  color: var(--muted);
}
@media (max-width: 750px) {
  .filter-line {
    gap: 8px;
    margin: 12px 0;
  }
  .kind-choices,
  .scope-options {
    flex-wrap: nowrap;
    overflow: auto;
    scrollbar-width: thin;
    padding: 2px 0;
  }
  .scope-filters {
    gap: 6px;
  }
  button,
  select {
    font-size: 13px;
    padding: 6px 11px;
    min-height: 40px;
  }
  select {
    max-width: 120px;
  }
  .scope-filters select {
    max-width: 120px;
  }
  .scope-options {
    padding-bottom: 5px;
  }
}
</style>
