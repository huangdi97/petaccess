<script setup lang="ts">
/**
 * The header image. A cover is decoration: it may not be used as evidence, which is
 * why evidence media is bound to a rule or observation instead of living here.
 */
import type { PlaceBundle } from "../runtime";
import { datasetFileUrl } from "../runtime";
import SpatialSketch from "./SpatialSketch.vue";

defineProps<{
  cover: PlaceBundle["media"][number] | null;
  source: PlaceBundle["sources"][number] | null;
  place: PlaceBundle["place"];
}>();
</script>

<template>
  <figure v-if="cover" class="pa-media">
    <img :src="datasetFileUrl(cover.url)" :alt="cover.caption" loading="lazy" />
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
  <template v-else>
    <SpatialSketch
      :location="place.location"
      :label="place.administrative_area_name ?? place.display_name"
      variant="place"
      :height="150"
    />
    <p class="pa-sketch-note">
      简化位置示意，非真实地图。不提供路线、导航与比例尺；只有坐标可信时才显示直线距离。
    </p>
  </template>
</template>

<style scoped src="./PlaceCover.css"></style>
