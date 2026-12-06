<script setup lang="ts">
/** 空间：无地图也能完成全部浏览/筛选任务（L0 城市目录）。 */
import { computed, onMounted, ref, watch } from "vue";
import { useRouter } from "vue-router";
import { getRuntime, runSearch, setCity, state } from "../store";
import { datasetFileUrl, summarizeRules, type RuleSummary } from "../runtime";
import { CATEGORY_LABELS, actionLabel, categoryLabel, formatTimestamp } from "../labels";
import type { CityDataset } from "@petaccess/static-data";
import PlaceTypeGlyph from "../../components/domain/PlaceTypeGlyph.vue";
import SpatialOverview from "../components/SpatialOverview.vue";
import PaIcon from "../../components/ui/PaIcon.vue";

const router = useRouter();
const city = ref<CityDataset | null>(null);
const loading = ref(false);
/** Default is the list: the schematic view is optional context, not a gate. */
const view = ref<"list" | "sketch">("list");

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

    <div class="pa-view-toggle" role="group" aria-label="视图">
      <button type="button" :class="{ 'is-on': view === 'list' }" @click="view = 'list'">
        <PaIcon name="list" size="sm" />列表
      </button>
      <button type="button" :class="{ 'is-on': view === 'sketch' }" @click="view = 'sketch'">
        <PaIcon name="map" size="sm" />示意
      </button>
    </div>

    <SpatialOverview
      v-if="view === 'sketch'"
      :places="state.searchResults"
      :height="220"
      @select="(id: string) => router.push(`/place/${id}`)"
    />

    <p v-if="loading" class="pa-note">正在读取本城市数据…</p>

    <ul v-else class="pa-list">
      <li v-for="place in state.searchResults" :key="place.place_id">
        <button
          type="button"
          class="pa-row"
          :data-category="place.category"
          @click="router.push(`/place/${place.place_id}`)"
        >
          <img
            v-if="state.covers[place.place_id]"
            class="pa-row-thumb"
            :class="`pa-thumb--${place.category}`"
            :src="datasetFileUrl(state.covers[place.place_id])"
            alt=""
            loading="lazy"
          />
          <span class="pa-row-title">
            <PlaceTypeGlyph :place-type="place.category" size="sm" />
            {{ place.display_name }}
            <span v-if="view === 'sketch' && place.location" class="pa-row-index">
              {{
                state.searchResults
                  .filter((item) => item.location)
                  .findIndex((item) => item.place_id === place.place_id) + 1
              }}
            </span>
          </span>
          <span class="pa-row-meta">
            <span class="pa-chip" :data-category="place.category">{{
              categoryLabel(place.category)
            }}</span>
            <template v-if="state.contextSummary[place.place_id]">
              · {{ actionLabel(state.action) }}
              {{ state.contextSummary[place.place_id].applicable }} 条适用<template
                v-if="state.contextSummary[place.place_id].conditional"
              >
                （{{ state.contextSummary[place.place_id].conditional }} 条条件）</template
              ><template v-if="state.contextSummary[place.place_id].prohibited">
                （{{ state.contextSummary[place.place_id].prohibited }} 条禁止）</template
              >
            </template>
            <template v-if="place.administrative_area_name">
              · {{ place.administrative_area_name }}</template
            >
            <template v-if="!place.location"> · 未收录坐标</template>
            <template v-if="summaries.get(place.place_id)?.current">
              · {{ summaries.get(place.place_id)?.current }} 条规则</template
            >
            <template v-if="summaries.get(place.place_id)?.sources">
              · 来源 {{ summaries.get(place.place_id)?.sources }}</template
            >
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

<style scoped src="./StaticSpacesView.css"></style>
