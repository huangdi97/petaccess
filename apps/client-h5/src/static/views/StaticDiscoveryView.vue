<script setup lang="ts">
/** 发现：先让用户完成一次查询，不要先要账号、宠物或定位。 */
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { state, runSearch, setCity } from "../store";
import { CATEGORY_LABELS, categoryLabel, formatTimestamp } from "../labels";

const router = useRouter();

const categories = Object.entries(CATEGORY_LABELS);
const coverage = computed(() => state.manifest?.coverage_statistics ?? null);
const emptyCopy = computed(() => {
  if (state.searching) return "";
  if (state.searchReason === "no_match") return "没有匹配的场所。换一个名称、品牌或别名试试。";
  if (state.searchReason === "city_not_loaded")
    return "当前城市尚未收录任何场所。这不是「没有动物准入规则」。";
  return "";
});

function pickCategory(category: string): void {
  state.searchCategory = state.searchCategory === category ? null : category;
  void runSearch(state.searchText, { keepText: true });
}

onMounted(() => {
  if (state.searchResults.length === 0) void runSearch(state.searchText, { keepText: true });
});
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <p class="pa-eyebrow">城市动物准入与共处信息</p>
      <h1>先查清楚，再走进去。</h1>
      <p class="pa-lede">
        这里收录城市公共空间的动物准入规则、现场事实与来源。不需要登录，也不要求你开定位。
      </p>
    </header>

    <div class="pa-city-row">
      <label class="pa-field">
        <span>城市</span>
        <select
          :value="state.cityId ?? ''"
          @change="setCity(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="city in state.cities" :key="city.city_id" :value="city.city_id">
            {{ city.display_name }}（{{ city.place_count }} 个场所）
          </option>
        </select>
      </label>
    </div>

    <form class="pa-search" @submit.prevent="runSearch(state.searchText)">
      <input
        v-model="state.searchText"
        type="search"
        placeholder="场所名、品牌名或别名，例如「示例滨江公园」"
        aria-label="搜索场所"
      />
      <button type="submit">{{ state.searching ? "搜索中…" : "搜索" }}</button>
    </form>

    <div class="pa-chips" role="group" aria-label="空间类别">
      <button
        v-for="[value, label] in categories"
        :key="value"
        type="button"
        class="pa-chip"
        :class="{ 'is-on': state.searchCategory === value }"
        @click="pickCategory(value)"
      >
        {{ label }}
      </button>
    </div>

    <p v-if="emptyCopy" class="pa-empty">{{ emptyCopy }}</p>

    <ul v-else class="pa-list">
      <li v-for="place in state.searchResults.slice(0, 8)" :key="place.place_id">
        <button type="button" class="pa-row" @click="router.push(`/place/${place.place_id}`)">
          <span class="pa-row-title">{{ place.display_name }}</span>
          <span class="pa-row-meta">
            {{ categoryLabel(place.category) }}
            <template v-if="place.administrative_area_name">
              · {{ place.administrative_area_name }}</template
            >
            <template v-if="!place.location"> · 未收录坐标</template>
          </span>
        </button>
      </li>
    </ul>

    <div class="pa-actions">
      <button type="button" class="pa-secondary" @click="router.push('/spaces')">
        按城市浏览全部空间
      </button>
    </div>

    <section v-if="state.history.length" class="pa-section">
      <h2>最近浏览</h2>
      <ul class="pa-list">
        <li v-for="entry in state.history.slice(0, 3)" :key="entry.place_id">
          <button type="button" class="pa-row" @click="router.push(`/place/${entry.place_id}`)">
            <span class="pa-row-title">{{ entry.place_id.slice(0, 8) }}</span>
            <span class="pa-row-meta">{{ formatTimestamp(entry.visited_at) }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section v-if="coverage" class="pa-section pa-coverage">
      <h2>当前数据覆盖</h2>
      <p>
        {{ coverage.cities }} 个城市 · {{ coverage.places }} 个场所 ·
        {{ coverage.rules }} 条已发布规则 · {{ coverage.reality_records }} 条现场记录 ·
        {{ coverage.sources }} 个来源。
      </p>
      <p class="pa-fine">
        数据版本 {{ state.manifest?.dataset_version }}，发布于
        {{ formatTimestamp(state.manifest?.published_at) }}。 数据是静态快照，不代表城市实时状态。
      </p>
      <p v-if="state.manifest?.publication_status === 'development_fixture'" class="pa-warn">
        当前为虚构测试数据（development fixture），不是真实场所，也不是真实公共数据。
      </p>
    </section>
  </section>
</template>

<style scoped>
.pa-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.pa-page-head h1 {
  font-size: 26px;
  line-height: 1.3;
  margin: 6px 0 8px;
  letter-spacing: -0.01em;
}
.pa-eyebrow {
  font-size: 12px;
  letter-spacing: 0.12em;
  color: var(--pa-color-accent);
}
.pa-lede {
  color: var(--pa-color-text-muted);
  font-size: 14px;
  line-height: 1.7;
}
.pa-city-row {
  display: flex;
  gap: 12px;
}
.pa-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: var(--pa-color-text-muted);
  flex: 1;
}
.pa-field select {
  font-size: 15px;
  padding: 9px 10px;
  border: 1px solid var(--pa-color-border-subtle);
  background: var(--pa-color-bg-surface);
  border-radius: 3px;
}
.pa-search {
  display: flex;
  gap: 8px;
}
.pa-search input {
  flex: 1;
  padding: 11px 12px;
  font-size: 15px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 3px;
  background: var(--pa-color-bg-surface);
}
.pa-search button {
  padding: 0 18px;
  border: 1px solid var(--pa-color-accent);
  background: var(--pa-color-accent);
  color: var(--pa-color-bg-surface);
  border-radius: 3px;
  font-size: 14px;
}
.pa-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.pa-chip {
  padding: 6px 10px;
  font-size: 13px;
  border: 1px solid var(--pa-color-border-subtle);
  background: transparent;
  border-radius: 2px;
  color: var(--pa-color-text-primary);
}
.pa-chip.is-on {
  border-color: var(--pa-color-accent);
  color: var(--pa-color-accent);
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
.pa-section {
  border-top: 1px solid var(--pa-color-border-subtle);
  padding-top: 14px;
}
.pa-section h2 {
  font-size: 14px;
  margin-bottom: 8px;
}
.pa-coverage p {
  font-size: 13px;
  line-height: 1.7;
  color: var(--pa-color-text-muted);
}
.pa-fine {
  font-size: 12px;
  margin-top: 6px;
}
.pa-warn {
  margin-top: 8px;
  color: var(--pa-color-status-conditional);
  background: var(--pa-color-status-conditional-bg);
  padding: 8px 10px;
  border-radius: 3px;
}
.pa-empty {
  font-size: 14px;
  color: var(--pa-color-text-muted);
  padding: 16px 0;
}
.pa-actions {
  display: flex;
  gap: 10px;
}
.pa-secondary {
  padding: 10px 14px;
  font-size: 14px;
  border: 1px solid var(--pa-color-border-subtle);
  background: var(--pa-color-bg-surface);
  border-radius: 3px;
}
</style>
