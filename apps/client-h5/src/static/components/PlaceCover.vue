<script setup lang="ts">
/**
 * The header image. A cover is decoration: it may not be used as evidence, which is
 * why evidence media is bound to a rule or observation instead of living here.
 * Several covers render as a swipeable gallery; one renders exactly as before.
 */
import { computed } from "vue";
import type { PlaceBundle } from "../runtime";
import { datasetFileUrl } from "../runtime";

const props = defineProps<{ bundle: PlaceBundle }>();

const gallery = computed(() => props.bundle.media.filter((item) => item.role === "cover"));
const cover = computed(() => gallery.value[0] ?? null);
const source = computed(() => {
  const item = cover.value;
  if (!item) return null;
  return props.bundle.sources.find((entry) => entry.source_id === item.source_id) ?? null;
});
</script>

<template>
  <figure v-if="cover" class="pa-media pa-hero">
    <div v-if="gallery.length > 1" class="pa-hero-strip">
      <img
        v-for="item in gallery"
        :key="item.media_id"
        :src="datasetFileUrl(item.url)"
        :alt="item.caption"
        loading="lazy"
      />
    </div>
    <img v-else :src="datasetFileUrl(cover.url)" :alt="cover.caption" loading="lazy" />
    <p v-if="gallery.length > 1" class="pa-hero-count">共 {{ gallery.length }} 张图</p>
    <div class="pa-hero-scrim">
      <slot name="title" />
    </div>
    <figcaption>
      {{ cover.caption }}
      <span class="pa-media-rights">头图 · 已审核</span>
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
    <p class="pa-cover-empty-title">{{ bundle.place.display_name }}</p>
    <p class="pa-cover-empty-note">
      该场所尚未发布头图。位置与到达方式不在这里示意——不把猜测画成地图。
    </p>
  </div>
</template>

<style scoped src="./PlaceCover.css"></style>
