<script setup lang="ts">
/** 搜索：先让用户完成一次查询，不要先要账号、宠物或定位。列表只在有查询时出现。 */
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { RULE_ACTIONS, type RuleAction } from "@petaccess/domain-core";
import type { QueryRole } from "../store";
import { state, runSearch, setAction, setCity, setQueryRole } from "../store";
import { ROLE_LABELS, actionLabel } from "../labels";
import { CATEGORY_LABELS, categoryLabel, formatTimestamp } from "../labels";
import { datasetFileUrl } from "../runtime";

const router = useRouter();

const categories = Object.entries(CATEGORY_LABELS);
const roles = ["browse_public_facts", "with_animal", "personal_coexistence_preference"] as const;
const actions = RULE_ACTIONS.map((value) => ({ value, label: actionLabel(value) }));
const coverage = computed(() => state.manifest?.coverage_statistics ?? null);
/** 没有查询就没有结果：这页负责回答，不负责陈列。 */
const hasQuery = computed(
  () => state.searchText.trim().length > 0 || state.searchCategory !== null,
);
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

    <section class="pa-context" aria-label="当前语境">
      <span class="pa-context-label">当前语境</span>
      <select
        :value="state.queryRole"
        aria-label="我的角色"
        @change="setQueryRole(($event.target as HTMLSelectElement).value as QueryRole)"
      >
        <option v-for="role in roles" :key="role" :value="role">{{ ROLE_LABELS[role] }}</option>
      </select>
      <select
        :value="state.action"
        aria-label="打算做什么"
        @change="setAction(($event.target as HTMLSelectElement).value as RuleAction)"
      >
        <option v-for="entry in actions" :key="entry.value" :value="entry.value">
          {{ entry.label }}
        </option>
      </select>
      <span class="pa-context-note">影响所有场所的结论，不改变已发布的规则。</span>
    </section>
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

    <p v-else-if="!hasQuery" class="pa-fine">
      还没有查询。输入名称，或直接去「场所」按城市和类别浏览。
    </p>

    <ul v-else class="pa-list">
      <li v-for="place in state.searchResults.slice(0, 3)" :key="place.place_id">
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
          <span class="pa-row-title">{{ place.display_name }}</span>
          <span class="pa-row-meta">
            <span class="pa-chip" :data-category="place.category">{{
              categoryLabel(place.category)
            }}</span>
            <template v-if="place.administrative_area_name">
              · {{ place.administrative_area_name }}</template
            >
          </span>
        </button>
      </li>
    </ul>

    <div class="pa-actions">
      <button type="button" class="pa-secondary" @click="router.push('/spaces')">
        浏览全部场所
      </button>
    </div>

    <section v-if="state.history.length" class="pa-section">
      <h2>最近查过</h2>
      <ul class="pa-list">
        <li v-for="entry in state.history.slice(0, 3)" :key="entry.place_id">
          <button type="button" class="pa-row" @click="router.push(`/place/${entry.place_id}`)">
            <span class="pa-row-title">
              {{ state.placeNames[entry.place_id] ?? "该场所未包含在当前数据包中" }}
            </span>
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

<style scoped src="./StaticDiscoveryView.css"></style>
