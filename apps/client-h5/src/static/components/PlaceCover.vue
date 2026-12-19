<script setup lang="ts">
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import PaIcon from "../../components/ui/PaIcon.vue";
import PlaceTypeGlyph from "../../components/domain/PlaceTypeGlyph.vue";
import { datasetFileUrl, type PlaceBundle } from "../runtime";
import { categoryLabel } from "../labels";

import { PLACEHOLDER_LABEL } from "../placeholders";
import PlaceholderImage from "./PlaceholderImage.vue";

const props = defineProps<{ bundle: PlaceBundle }>();
const router = useRouter();
const failed = ref<string[]>([]);
const gallery = computed(() =>
  props.bundle.media.filter(
    (item) =>
      item.role === "cover" && item.media_type === "image" && !failed.value.includes(item.media_id),
  ),
);
function source(id: string) {
  return props.bundle.sources.find((entry) => entry.source_id === id);
}

function back() {
  if (window.history.state?.back) router.back();
  else void router.push("/spaces");
}
</script>
<template>
  <div class="place-cover">
    <button class="place-back" type="button" aria-label="返回" @click="back">
      <PaIcon name="arrow-left" />
    </button>
    <figure v-if="gallery.length" class="pa-media pa-hero">
      <div v-if="gallery.length > 1" class="pa-hero-strip">
        <img
          v-for="item in gallery"
          :key="item.media_id"
          :src="datasetFileUrl(item.url)"
          :alt="item.caption"
          @error="failed.push(item.media_id)"
        />
      </div>
      <img
        v-else
        :src="datasetFileUrl(gallery[0].url)"
        :alt="gallery[0].caption"
        @error="failed.push(gallery[0].media_id)"
      />
      <figcaption>
        <details>
          <summary>头图来源{{ gallery.length > 1 ? " · " + gallery.length + " 张" : "" }}</summary>
          <div v-for="item in gallery" :key="item.media_id" class="pa-media-source">
            <p>{{ item.caption }}</p>
            <p v-if="item.attribution">
              {{ item.attribution }}
              <a
                v-if="item.license_url"
                :href="item.license_url"
                target="_blank"
                rel="noopener noreferrer"
                >{{ item.license }}</a
              >
            </p>
            <a
              v-if="source(item.source_id)?.url"
              :href="source(item.source_id)?.url ?? undefined"
              target="_blank"
              rel="noopener noreferrer"
              >{{ source(item.source_id)?.title }}</a
            >
            <span v-else>{{ source(item.source_id)?.title ?? "来源未收录" }}（无公开链接）</span>
          </div>
        </details>
      </figcaption>
    </figure>
    <div v-else class="pa-cover-empty">
      <div class="pa-cover-placeholder">
        <PlaceholderImage :category="bundle.place.category">
          <template #badge>
            <span class="pa-cover-placeholder-label">{{ PLACEHOLDER_LABEL }}</span>
          </template>
          <template #fallback>
            <span class="pa-cover-placeholder-icon">
              <PlaceTypeGlyph :place-type="bundle.place.category" size="sm" />
              {{ categoryLabel(bundle.place.category) }}
            </span>
          </template>
        </PlaceholderImage>
      </div>
      <p class="pa-cover-empty-line">
        {{ categoryLabel(bundle.place.category) }} · 暂无实拍头图，上图为同类{{ PLACEHOLDER_LABEL }}
      </p>
    </div>
  </div>
</template>
<style scoped src="./PlaceCover.css"></style>
