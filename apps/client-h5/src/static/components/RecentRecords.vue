<script setup lang="ts">
/** 全市最近的现场记录：探索页「全部记录」。只读已发布的现场摘要，按时间倒序。 */
import { computed } from "vue";
import { useRouter } from "vue-router";
import { state } from "../store";

const router = useRouter();
const records = computed(() => {
  const reality = state.catalog?.reality ?? [];
  return [...reality]
    .sort((a, b) => (a.observed_at < b.observed_at ? 1 : -1))
    .slice(0, 6)
    .map((record) => ({
      id: record.reality_id,
      placeId: record.place_id,
      place: state.placeNames[record.place_id] ?? "",
      date: record.observed_at.slice(0, 10),
      summary: record.summary,
    }));
});
</script>

<template>
  <section v-if="records.length" class="pa-block pa-records">
    <div class="pa-records-head">
      <h2>最近现场</h2>
      <button type="button" class="pa-link" @click="router.push('/archive')">全部记录</button>
    </div>
    <ul class="pa-list">
      <li v-for="record in records" :key="record.id">
        <button type="button" class="pa-link" @click="router.push('/place/' + record.placeId)">
          <span class="pa-item-head">{{ record.place }} · {{ record.date }}</span>
        </button>
        <p class="pa-meta">{{ record.summary }}</p>
      </li>
    </ul>
  </section>
</template>
