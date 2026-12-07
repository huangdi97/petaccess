<script setup lang="ts">
/**
 * Evidence media, one card per item. This component exists so a picture cannot be
 * read as a fact on its own: it always travels with its caption, its capture time,
 * its rights grant, and the source it came from.
 */
import type { PlaceBundle } from "../runtime";
import { datasetFileUrl } from "../runtime";
import { formatTimestamp } from "../labels";

const props = defineProps<{
  items: PlaceBundle["media"];
  sources: PlaceBundle["sources"];
}>();

function sourceOf(sourceId: string) {
  return props.sources.find((source) => source.source_id === sourceId) ?? null;
}
</script>

<template>
  <ul class="pa-evidence-media">
    <li v-for="item in items" :key="item.media_id" class="pa-evidence-item">
      <img
        v-if="item.media_type === 'image'"
        class="pa-evidence-frame"
        :src="datasetFileUrl(item.url)"
        :alt="item.caption"
        loading="lazy"
      />
      <video
        v-else
        class="pa-evidence-frame"
        :src="datasetFileUrl(item.url)"
        :poster="item.poster_url ? datasetFileUrl(item.poster_url) : undefined"
        controls
        playsinline
        preload="metadata"
      >
        该视频无法播放。
      </video>
      <p class="pa-evidence-caption">
        {{ item.caption }}
        <span class="pa-media-rights">证据 · 已审核 · {{ item.rights }}</span>
      </p>
      <p v-if="item.attribution" class="pa-evidence-meta">
        图片：{{ item.attribution }}
        <template v-if="item.license_url">
          ·
          <a :href="item.license_url" target="_blank" rel="noopener noreferrer">{{
            item.license
          }}</a>
        </template>
      </p>
      <p class="pa-evidence-meta">
        审核：{{ item.reviewer }} · {{ formatTimestamp(item.reviewed_at) }}
      </p>
      <p class="pa-evidence-meta">
        <template v-if="item.captured_at"
          >拍摄于 {{ formatTimestamp(item.captured_at) }} ·
        </template>
        <a
          v-if="sourceOf(item.source_id)?.url"
          :href="sourceOf(item.source_id)?.url ?? '#'"
          target="_blank"
          rel="noopener noreferrer"
          >来源：{{ sourceOf(item.source_id)?.title }}</a
        >
        <span v-else>来源：{{ sourceOf(item.source_id)?.title ?? "未收录" }}（无公开链接）</span>
      </p>
    </li>
  </ul>
</template>

<style scoped src="./PlaceMediaList.css"></style>
