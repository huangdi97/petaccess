<script setup lang="ts">
/**
 * The source trail for one place: every source anything here rests on, each with
 * its page or an explicit statement that it has none.
 */
import type { PlaceBundle } from "../runtime";
import { directnessLabel, formatTimestamp, sourceTypeLabel } from "../labels";

defineProps<{
  entries: { id: string; source: PlaceBundle["sources"][number] | null }[];
  evidence: PlaceBundle["evidence"];
}>();
</script>

<template>
  <div v-for="entry in entries" :key="entry.id" class="pa-source">
    <p class="pa-source-title">{{ entry.source?.title ?? "来源未收录" }}</p>
    <p class="pa-rule-meta">
      {{ sourceTypeLabel(entry.source?.source_type) }} ·
      {{ directnessLabel(entry.source?.directness) }} · 发布主体
      {{ entry.source?.issuer ?? "未记录" }} · 发布 {{ formatTimestamp(entry.source?.issued_at) }} ·
      检索 {{ formatTimestamp(entry.source?.retrieved_at) }} · 权利
      {{ entry.source?.rights ?? "未标注" }}
    </p>
    <p v-if="entry.source?.issuer_verification === 'unverified_fixture'" class="pa-rule-meta">
      演示数据：该来源为虚构，链接不会指向真实页面。
    </p>
    <a v-if="entry.source?.url" :href="entry.source.url" target="_blank" rel="noopener noreferrer"
      >打开原始来源</a
    >
    <p v-else class="pa-rule-meta">该来源没有公开链接（如现场标识、内部通知）。</p>
  </div>
  <div v-for="excerpt in evidence" :key="excerpt.evidence_id" class="pa-evidence">
    <p>“{{ excerpt.excerpt ?? "（未收录摘录）" }}”</p>
    <p class="pa-rule-meta">采集于 {{ formatTimestamp(excerpt.captured_at) }}</p>
  </div>
</template>
