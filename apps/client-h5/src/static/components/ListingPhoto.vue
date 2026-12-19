<script setup lang="ts">
/**
 * 卡片上的图：有实拍头图用实拍；没有就用分类占位图（带「示意图」角标），
 * 连占位图都缺时退回图标块。三层都由 PlaceholderImage 负责降级，不会出现裂图。
 */
import { ref } from "vue";
import type { PlaceRecord } from "@petaccess/static-data";
import { state } from "../store";
import { datasetFileUrl } from "../runtime";
import { categoryLabel } from "../labels";
import { PLACEHOLDER_LABEL } from "../placeholders";
import PlaceholderImage from "./PlaceholderImage.vue";
import PaIcon from "../../components/ui/PaIcon.vue";

defineProps<{ place: PlaceRecord }>();
const failed = ref("");
</script>

<template>
  <img
    v-if="state.covers[place.place_id] && failed !== place.place_id"
    class="cover"
    :src="datasetFileUrl(state.covers[place.place_id])"
    alt=""
    @error="failed = place.place_id"
  />
  <span v-else class="cover fallback" :data-kind="place.category">
    <PlaceholderImage :category="place.category">
      <template #badge
        ><span class="ph-label">{{ PLACEHOLDER_LABEL }}</span></template
      >
      <template #fallback>
        <span class="ph-icon">
          <PaIcon :name="place.category === 'park' ? 'map' : 'building'" :size="24" />
          {{ categoryLabel(place.category) }}
        </span>
      </template>
    </PlaceholderImage>
  </span>
</template>

<style scoped>
.cover {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  background: var(--pa-color-bg-sunken);
}
.fallback {
  position: relative;
  display: block;
  padding: 0;
  overflow: hidden;
  background: var(--pa-color-accent-weak);
}
.fallback :deep(img) {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.ph-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  flex-direction: column;
  width: 100%;
  height: 100%;
  color: var(--pa-color-accent);
  font-weight: 600;
  font-size: 12px;
}
.ph-label {
  position: absolute;
  left: 6px;
  bottom: 6px;
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 11px;
  font-weight: 500;
  color: var(--pa-color-text-on-media);
  background: var(--pa-color-scrim);
}
</style>
