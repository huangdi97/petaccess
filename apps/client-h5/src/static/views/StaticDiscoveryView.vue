<script setup lang="ts">
/** 搜索：先让用户完成一次查询，不要先要账号、宠物或定位。列表只在有查询时出现。 */
import { computed, onMounted, ref } from "vue";
import { useRouter } from "vue-router";
import { state, runSearch, setAction, setCity, setQueryRole } from "../store";
import SearchFilters from "../components/SearchFilters.vue";
import HomeHero from "../components/HomeHero.vue";
import SearchResults from "../components/SearchResults.vue";
import SearchPreview from "../components/SearchPreview.vue";
import DiscoveryTail from "../components/DiscoveryTail.vue";
import QuickEntries from "../components/QuickEntries.vue";

const router = useRouter();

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

/** Quick entry: only places with published field records. */
const observedOnly = ref(false);

function toggleObserved(): void {
  observedOnly.value = !observedOnly.value;
}

function pickQuickCategory(category: string): void {
  state.searchCategory = state.searchCategory === category ? null : category;
  void runSearch(state.searchText, { keepText: true });
}

const visibleResults = computed(() => {
  const rows = observedOnly.value
    ? state.searchResults.filter((place) => (state.placeStats[place.place_id]?.reality ?? 0) > 0)
    : state.searchResults;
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
      <p class="pa-lede">基于规则、现场与证据的城市空间信息。无需登录。</p>
    </header>

    <form class="pa-search pa-search--hero" @submit.prevent="runSearch(state.searchText)">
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

    <QuickEntries
      :observed-only="observedOnly"
      :category="state.searchCategory"
      @observed="toggleObserved"
      @category="pickQuickCategory"
      @all="router.push('/spaces')"
    />

    <HomeHero
      :cities="state.cities"
      :city-id="state.cityId"
      :query-role="state.queryRole"
      :action="state.action"
      :areas="state.placeAreas"
      :place-count="coverage?.places ?? 0"
      :rule-count="coverage?.rules ?? 0"
      :source-count="coverage?.sources ?? 0"
      :is-fixture="state.manifest?.publication_status === 'development_fixture'"
      :category="state.searchCategory"
      @city="setCity"
      @role="setQueryRole"
      @action="setAction"
      @category="pickCategory"
    />

    <div class="pa-search-pane">
      <SearchResults
        :empty-copy="emptyCopy"
        :has-query="hasQuery"
        :results="visibleResults.slice(0, 3)"
        :suggestions="suggestions"
        :stats="state.placeStats"
        @open="openPlace"
      />

      <SearchPreview
        :place="visibleResults[0] ?? null"
        :stats="state.placeStats"
        :counts="state.contextSummary"
        :action="state.action"
      />
    </div>

    <SearchFilters
      :areas="areas"
      :area-id="state.searchAreaId"
      :conclusion="conclusion"
      :can-filter-by-conclusion="canFilterByConclusion"
      @area="pickArea"
      @conclusion="pickConclusion"
    />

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
