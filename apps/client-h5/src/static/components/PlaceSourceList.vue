<script setup lang="ts">
/**
 * The source trail for one place: every source anything here rests on, as
 * label/value pairs — a page to open, or an explicit statement that there is none.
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
    <dl class="pa-pairs">
      <div>
        <dt>来源类型</dt>
        <dd>
          {{ sourceTypeLabel(entry.source?.source_type) }}
          <template v-if="entry.source?.directness">
            · {{ directnessLabel(entry.source?.directness) }}</template
          >
        </dd>
      </div>
      <div>
        <dt>发布主体</dt>
        <dd>{{ entry.source?.issuer ?? "未记录" }}</dd>
      </div>
      <div>
        <dt>检索时间</dt>
        <dd>{{ formatTimestamp(entry.source?.retrieved_at) }}</dd>
      </div>
      <div>
        <dt>权利</dt>
        <dd>{{ entry.source?.rights ?? "未标注" }}</dd>
      </div>
    </dl>
    <p v-if="entry.source?.issuer_verification === 'unverified_fixture'" class="pa-source-note">
      演示数据：该来源为虚构，链接不会指向真实页面。
    </p>
    <p class="pa-source-link">
      <a v-if="entry.source?.url" :href="entry.source.url" target="_blank" rel="noopener noreferrer"
        >打开原始来源</a
      >
      <span v-else>该来源没有公开链接（如现场标识、内部通知）。</span>
    </p>
  </div>
  <div v-for="excerpt in evidence" :key="excerpt.evidence_id" class="pa-source">
    <p class="pa-source-title">摘录</p>
    <blockquote class="pa-quote">“{{ excerpt.excerpt ?? "（未收录摘录）" }}”</blockquote>
    <p class="pa-source-note">采集于 {{ formatTimestamp(excerpt.captured_at) }}</p>
  </div>
</template>

<style scoped src="./PlaceSourceList.css"></style>
