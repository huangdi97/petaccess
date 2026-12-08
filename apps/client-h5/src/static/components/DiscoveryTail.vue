<script setup lang="ts">
/** History and coverage: what this device has looked at, and what the snapshot holds. */
import { formatTimestamp } from "../labels";

const props = defineProps<{
  history: { place_id: string; visited_at: string }[];
  placeNames: Record<string, string>;
  coverage: {
    cities: number;
    places: number;
    rules: number;
    reality_records: number;
    sources: number;
  } | null;
  datasetVersion: string | null | undefined;
  isFixture: boolean;
}>();

const emit = defineEmits<{ open: [placeId: string] }>();
</script>

<template>
  <section v-if="props.history.length" class="pa-section">
    <h2>最近查过</h2>
    <ul class="pa-list">
      <li v-for="entry in props.history.slice(0, 3)" :key="entry.place_id">
        <button type="button" class="pa-row" @click="emit('open', entry.place_id)">
          <span class="pa-row-title">
            {{ props.placeNames[entry.place_id] ?? "该场所未包含在当前数据包中" }}
          </span>
          <span class="pa-row-meta">{{ formatTimestamp(entry.visited_at) }}</span>
        </button>
      </li>
    </ul>
  </section>

  <section v-if="props.coverage" class="pa-section pa-coverage">
    <h2>当前数据覆盖</h2>
    <p>
      {{ props.coverage.cities }} 个城市 · {{ props.coverage.places }} 个场所 ·
      {{ props.coverage.rules }} 条已发布规则 · {{ props.coverage.reality_records }} 条现场记录 ·
      {{ props.coverage.sources }} 个来源。
    </p>
    <p class="pa-fine">版本 {{ props.datasetVersion }} · 静态快照，不代表实时状态。</p>
    <p v-if="props.isFixture" class="pa-warn">
      当前为虚构测试数据（development fixture），不是真实场所，也不是真实公共数据。
    </p>
  </section>
</template>

<style scoped src="./DiscoveryTail.css"></style>
