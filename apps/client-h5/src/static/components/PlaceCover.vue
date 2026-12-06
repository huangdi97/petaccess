<script setup lang="ts">
/**
 * The header image. A cover is decoration: it may not be used as evidence, which is
 * why evidence media is bound to a rule or observation instead of living here.
 */
import type { PlaceBundle } from "../runtime";
import { datasetFileUrl } from "../runtime";

defineProps<{
  cover: PlaceBundle["media"][number] | null;
  source: PlaceBundle["sources"][number] | null;
  place: PlaceBundle["place"];
}>();
</script>

<template>
  <figure v-if="cover" class="pa-media pa-hero">
    <img :src="datasetFileUrl(cover.url)" :alt="cover.caption" loading="lazy" />
    <div class="pa-hero-scrim">
      <slot name="title" />
    </div>
    <figcaption>
      {{ cover.caption }}
      <span class="pa-media-rights">头图 · 已审核 · {{ cover.rights }}</span>
    </figcaption>
    <p v-if="cover.attribution" class="pa-media-credit">
      图片：{{ cover.attribution }}
      <template v-if="cover.license_url">
        ·
        <a :href="cover.license_url" target="_blank" rel="noopener noreferrer">{{
          cover.license
        }}</a>
      </template>
    </p>
    <p v-if="source?.url" class="pa-media-source">
      图片来源：{{ source.title }}
      <a :href="source.url" target="_blank" rel="noopener noreferrer">打开原始来源</a>
    </p>
    <p v-else class="pa-media-source">来源：{{ source?.title ?? "未收录" }}（无公开链接）</p>
  </figure>
  <div v-else class="pa-cover-empty">
    <p class="pa-cover-empty-title">{{ place.display_name }}</p>
    <p class="pa-cover-empty-note">
      该场所尚未发布头图。位置与到达方式不在这里示意——不把猜测画成地图。
    </p>
  </div>
</template>

<style scoped src="./PlaceCover.css"></style>
