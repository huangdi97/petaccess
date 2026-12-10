<script setup lang="ts">
/**
 * Map, without a fake map. The dataset holds coordinates for a minority of places,
 * so a drawn tile would imply coverage we do not have. This page organises places
 * by district, offers one-tap distance when the visitor allows location, and says
 * plainly what is missing.
 */
import { computed, onMounted } from "vue";
import { useRouter } from "vue-router";
import { state, runSearch } from "../store";
import { categoryLabel } from "../labels";
import { distanceFor, locate, locating, locationNote, origin } from "../geo";

const router = useRouter();

type Place = (typeof state.searchResults)[number];

const groups = computed(() => {
  const byArea = new Map<string, Place[]>();
  for (const place of state.searchResults) {
    const key = place.administrative_area_name ?? "位置未收录";
    byArea.set(key, [...(byArea.get(key) ?? []), place]);
  }
  return [...byArea.entries()]
    .map(([area, places]) => {
      const counts = { allowed: 0, conditional: 0, prohibited: 0 };
      for (const place of places) {
        const summary = state.contextSummary[place.place_id];
        if (!summary || !summary.applicable) continue;
        if (summary.prohibited > 0) counts.prohibited += 1;
        else if (summary.conditional > 0) counts.conditional += 1;
        else counts.allowed += 1;
      }
      return {
        area,
        counts,
        total: places.length,
        places: [...places].sort((a, b) => (distanceFor(a) ?? 1e9) - (distanceFor(b) ?? 1e9)),
      };
    })
    .sort((a, b) => b.places.length - a.places.length);
});

const withCoordinates = computed(
  () => state.searchResults.filter((place) => place.location).length,
);

onMounted(() => {
  if (state.searchResults.length === 0) void runSearch("", { keepText: true });
});
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>地图</h1>
      <p class="pa-lede">按行政区看已收录场所，需要时再取一次你的位置来算距离。</p>
    </header>

    <div class="pa-actions">
      <button type="button" class="pa-secondary" :disabled="locating" @click="locate">
        {{ locating ? "定位中…" : origin ? "重新定位" : "用我的位置排序" }}
      </button>
      <span class="pa-fine"
        >{{ withCoordinates }} / {{ state.searchResults.length }} 个场所有坐标</span
      >
    </div>
    <p v-if="locationNote" class="pa-fine">{{ locationNote }}</p>

    <section v-for="group in groups" :key="group.area" class="pa-block">
      <h2>{{ group.area }}</h2>
      <p
        v-if="group.counts.allowed + group.counts.conditional + group.counts.prohibited > 0"
        class="pa-meta"
      >
        {{ group.total }} 个场所 · 允许 {{ group.counts.allowed }} · 有条件
        {{ group.counts.conditional }} · 禁止 {{ group.counts.prohibited }}
      </p>
      <p v-else class="pa-meta">{{ group.total }} 个场所 · 未指定动物语境，不逐个给结论</p>
      <ul class="pa-list">
        <li v-for="place in group.places" :key="place.place_id">
          <button type="button" class="pa-row" @click="router.push(`/place/${place.place_id}`)">
            <span class="pa-row-title">{{ place.display_name }}</span>
            <span class="pa-row-meta">
              <span class="pa-chip" :data-category="place.category">{{
                categoryLabel(place.category)
              }}</span>
              <span v-if="distanceFor(place) !== null" class="pa-verdict-chip">
                {{ distanceFor(place) }} km
              </span>
              <span v-else class="pa-fine">无坐标</span>
            </span>
          </button>
        </li>
      </ul>
    </section>

    <p class="pa-fine">
      地图底图尚未接入：这里没有街道与点位，只有行政区与距离。没有坐标的场所不会被画到任何位置。
    </p>
  </section>
</template>
