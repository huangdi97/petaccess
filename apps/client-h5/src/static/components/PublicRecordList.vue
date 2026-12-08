<script setup lang="ts">
/** Public, verified field records. Separate from private observations by design. */
import { factTypeLabel, formatTimestamp } from "../labels";
import type { PlaceBundle } from "../runtime";

const props = defineProps<{ records: PlaceBundle["reality"] }>();
</script>

<template>
  <section class="pa-block">
    <h2>已发布的现场记录</h2>
    <p v-if="!props.records.length" class="pa-empty">
      尚未选择场所，或该场所暂无已核验的公开记录。没有记录不等于没有动物出现。
    </p>
    <article v-for="record in props.records" :key="record.reality_id" class="pa-item">
      <p class="pa-item-head">
        <span class="pa-badge pa-badge-public">已核验 · 公开</span>
        {{ record.summary || factTypeLabel(record.fact_type) }}
      </p>
      <p class="pa-meta">
        观察于 {{ formatTimestamp(record.observed_at) }} · 核验
        {{ formatTimestamp(record.verified_at) }}
      </p>
    </article>
  </section>
</template>
