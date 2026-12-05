<script setup lang="ts">
/** 空间：无地图也能完成全部浏览/筛选任务（L0 城市目录）。 */
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { getRuntime, runSearch, setCity, state } from "../store";
import { summarizeRules, type RuleSummary } from "../runtime";
import { CATEGORY_LABELS, categoryLabel, formatTimestamp } from "../labels";
import type { CityDataset } from "@petaccess/static-data";

const router = useRouter();
const city = ref<CityDataset | null>(null);
const loading = ref(false);

const categories = Object.entries(CATEGORY_LABELS);
const summaries = computed(() => {
  const map = new Map<string, RuleSummary>();
  if (!city.value) return map;
  for (const place of city.value.places) {
    map.set(
      place.place_id,
      summarizeRules(city.value.rules.filter((rule) => rule.place_id === place.place_id)),
    );
  }
  return map;
});
const areas = computed(() => {
  const seen = new Map<string, string>();
  for (const place of city.value?.places ?? []) {
    if (place.administrative_area_id) {
      seen.set(
        place.administrative_area_id,
        place.administrative_area_name ?? place.administrative_area_id,
      );
    }
  }
  return [...seen.entries()];
});

async function loadCity(): Promise<void> {
  if (!state.cityId) return;
  loading.value = true;
  city.value = await getRuntime().publicRepository.loadCity(state.cityId);
  loading.value = false;
  await runSearch(state.searchText, { keepText: true });
}

watch(() => state.cityId, loadCity);
onMounted(loadCity);
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>空间</h1>
      <p class="pa-lede">
        按城市、区域与类别浏览已收录场所。地图不是必需的：列表本身就是完整入口。
      </p>
    </header>

    <div class="pa-filters">
      <select
        :value="state.cityId ?? ''"
        aria-label="城市"
        @change="setCity(($event.target as HTMLSelectElement).value)"
      >
        <option v-for="entry in state.cities" :key="entry.city_id" :value="entry.city_id">
          {{ entry.display_name }}
        </option>
      </select>
      <select
        :value="state.searchAreaId ?? ''"
        aria-label="行政区"
        @change="
          state.searchAreaId = ($event.target as HTMLSelectElement).value || null;
          runSearch(state.searchText, { keepText: true });
        "
      >
        <option value="">全部区域</option>
        <option v-for="[id, name] in areas" :key="id" :value="id">{{ name }}</option>
      </select>
      <select
        :value="state.searchCategory ?? ''"
        aria-label="类别"
        @change="
          state.searchCategory = ($event.target as HTMLSelectElement).value || null;
          runSearch(state.searchText, { keepText: true });
        "
      >
        <option value="">全部类别</option>
        <option v-for="[value, label] in categories" :key="value" :value="value">
          {{ label }}
        </option>
      </select>
    </div>

    <p v-if="loading" class="pa-note">正在读取本城市数据…</p>

    <ul v-else class="pa-list">
      <li v-for="place in state.searchResults" :key="place.place_id">
        <button type="button" class="pa-row" @click="router.push(`/place/${place.place_id}`)">
          <span class="pa-row-title">{{ place.display_name }}</span>
          <span class="pa-row-meta">
            {{ categoryLabel(place.category) }}
            <template v-if="place.administrative_area_name">
              · {{ place.administrative_area_name }}</template
            >
            <template v-if="!place.location"> · 未收录坐标</template>
          </span>
          <span class="pa-row-rules">
            已发布规则 {{ summaries.get(place.place_id)?.current ?? 0 }} · 条件
            {{ summaries.get(place.place_id)?.conditional ?? 0 }} · 区域级
            {{ summaries.get(place.place_id)?.zoneScoped ?? 0 }} · 来源
            {{ summaries.get(place.place_id)?.sources ?? 0 }}
          </span>
        </button>
      </li>
    </ul>

    <p v-if="!loading && state.searchResults.length === 0" class="pa-empty">
      {{
        state.searchReason === "no_match"
          ? "当前筛选条件没有匹配的场所。"
          : "当前城市尚未收录场所。"
      }}
    </p>

    <p class="pa-fine">
      更新于 {{ formatTimestamp(state.manifest?.published_at) }} · 数据版本
      {{ state.manifest?.dataset_version }} ·
      排序仅按名称/相关度，不按动物出现情况，也不产出任何评分。
    </p>
  </section>
</template>

<style scoped>
.pa-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.pa-page-head h1 {
  font-size: 24px;
  margin-bottom: 6px;
}
.pa-lede {
  font-size: 14px;
  line-height: 1.7;
  color: var(--pa-color-text-muted);
}
.pa-filters {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 8px;
}
.pa-filters select {
  padding: 9px 8px;
  font-size: 13px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 3px;
  background: var(--pa-color-bg-surface);
  min-width: 0;
}
.pa-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.pa-list li + li {
  border-top: 1px solid var(--pa-color-border-subtle);
}
.pa-row {
  width: 100%;
  text-align: left;
  background: none;
  border: 0;
  padding: 12px 2px;
  display: flex;
  flex-direction: column;
  gap: 3px;
  cursor: pointer;
}
.pa-row-title {
  font-size: 15px;
}
.pa-row-meta {
  font-size: 12px;
  color: var(--pa-color-text-muted);
}
.pa-row-rules {
  font-size: 12px;
  color: var(--pa-color-accent);
}
.pa-note,
.pa-empty {
  font-size: 13px;
  color: var(--pa-color-text-muted);
  padding: 14px 0;
}
.pa-fine {
  font-size: 12px;
  color: var(--pa-color-text-muted);
  line-height: 1.7;
  border-top: 1px solid var(--pa-color-border-subtle);
  padding-top: 10px;
}
@media (max-width: 420px) {
  .pa-filters {
    grid-template-columns: 1fr;
  }
}
</style>
