<script setup lang="ts">
/** 搜索：先让用户完成一次查询，不要先要账号、宠物或定位。列表只在有查询时出现。 */
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { state, runSearch, setAction, setCity, setQueryRole } from "../store";
import { CATEGORY_LABELS } from "../labels";
import SearchFilters from "../components/SearchFilters.vue";
import SearchContext from "../components/SearchContext.vue";
import SearchResults from "../components/SearchResults.vue";
import DiscoveryTail from "../components/DiscoveryTail.vue";
import CityCard from "../components/CityCard.vue";

const router = useRouter();

const categories = Object.entries(CATEGORY_LABELS);
const coverage = computed(() => state.manifest?.coverage_statistics ?? null);
/** 没有查询就没有结果：这页负责回答，不负责陈列。 */
const hasQuery = computed(
  () =>
    state.searchText.trim().length > 0 ||
    state.searchCategory !== null ||
    state.searchAreaId !== null,
);

/** Areas come from the loaded city, not from a hard-coded list. */
const areas = computed(() => state.placeAreas);

const conclusion = ref<"all" | "allowed" | "conditional" | "prohibited">("all");
/** The conclusion filter needs an animal context; without one there is no verdict to filter on. */
const canFilterByConclusion = computed(() => state.queryRole !== "browse_public_facts");

const visibleResults = computed(() => {
  const rows = state.searchResults;
  if (conclusion.value === "all" || !canFilterByConclusion.value) return rows;
  return rows.filter((place) => {
    const summary = state.contextSummary[place.place_id];
    if (!summary) return false;
    if (conclusion.value === "allowed")
      return summary.prohibited === 0 && summary.conditional === 0;
    if (conclusion.value === "conditional") return summary.conditional > 0;
    return summary.prohibited > 0;
  });
});

/** Before saying "no match", suggest what the typed prefix might have meant. */
const suggestions = computed(() => {
  const query = state.searchText.trim();
  if (state.searchReason !== "no_match" || query.length < 2) return [];
  const head = query.slice(0, 2);
  return Object.entries(state.placeNames)
    .filter(([, name]) => name.includes(head))
    .slice(0, 3)
    .map(([placeId, name]) => ({ place_id: placeId, display_name: name }));
});

/** Typing should answer, not wait for a click: the query runs as you type. */
let searchTimer: ReturnType<typeof setTimeout> | null = null;
function onSearchInput(): void {
  if (searchTimer) clearTimeout(searchTimer);
  searchTimer = setTimeout(() => {
    void runSearch(state.searchText, { keepText: true });
  }, 250);
}

function clearSearch(): void {
  state.searchText = "";
  void runSearch("", { keepText: true });
}

function openPlace(placeId: string): void {
  void router.push(`/place/${placeId}`);
}

function pickArea(value: string): void {
  state.searchAreaId = value || null;
  void runSearch(state.searchText, { keepText: true });
}
function pickConclusion(value: "all" | "allowed" | "conditional" | "prohibited"): void {
  conclusion.value = value;
}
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
      <p class="pa-lede">城市公共空间的动物准入规则、现场事实与来源。无需登录，不要求定位。</p>
    </header>

    <CityCard
      :city-name="
        state.cities.find((city) => city.city_id === state.cityId)?.display_name ?? '未选择城市'
      "
      :place-count="coverage?.places ?? 0"
      :rule-count="coverage?.rules ?? 0"
      :source-count="coverage?.sources ?? 0"
      :areas="state.placeAreas"
      :is-fixture="state.manifest?.publication_status === 'development_fixture'"
    />

    <SearchContext
      :cities="state.cities"
      :city-id="state.cityId"
      :query-role="state.queryRole"
      :action="state.action"
      @city="setCity"
      @role="setQueryRole"
      @action="setAction"
    />
    <form class="pa-search" @submit.prevent="runSearch(state.searchText)">
      <input
        v-model="state.searchText"
        @input="onSearchInput"
        type="search"
        placeholder="场所名、品牌名或别名，例如「示例滨江公园」"
        aria-label="搜索场所"
      />
      <button v-if="state.searchText" type="button" class="pa-search-clear" @click="clearSearch">
        ×
      </button>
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

    <div v-if="state.searching" class="pa-skeleton" aria-hidden="true">
      <span class="pa-skeleton-row"></span>
      <span class="pa-skeleton-row"></span>
      <span class="pa-skeleton-row"></span>
    </div>

    <SearchResults
      :empty-copy="emptyCopy"
      :has-query="hasQuery"
      :results="visibleResults.slice(0, 3)"
      :suggestions="suggestions"
      @open="openPlace"
    />

    <SearchFilters
      :areas="areas"
      :area-id="state.searchAreaId"
      :conclusion="conclusion"
      :can-filter-by-conclusion="canFilterByConclusion"
      @area="pickArea"
      @conclusion="pickConclusion"
    />

    <div class="pa-actions">
      <button type="button" class="pa-secondary" @click="router.push('/spaces')">
        浏览全部场所
      </button>
    </div>

    <DiscoveryTail
      :history="state.history"
      :place-names="state.placeNames"
      :coverage="coverage"
      :dataset-version="state.manifest?.dataset_version"
      :is-fixture="state.manifest?.publication_status === 'development_fixture'"
      @open="openPlace"
    />
  </section>
</template>

<style scoped src="./StaticDiscoveryView.css"></style>
