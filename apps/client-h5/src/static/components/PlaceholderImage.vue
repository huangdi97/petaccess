<script setup lang="ts">
/**
 * 分类占位图。按类别名在 media/placeholders/ 里找图（jpg → jpeg → png → webp → svg），
 * 找不到就退回 park，再找不到就交给 #fallback 插槽（图标块）。绝不出现裂图。
 * 图上永远带「示意图」角标，避免被当成该场所的实拍。
 */
import { computed, ref, watch } from "vue";
import { placeholderCandidates } from "../placeholders";

const props = defineProps<{ category?: string | null; alt?: string }>();

const index = ref(0);
const sources = computed(() => placeholderCandidates(props.category));
const src = computed(() => sources.value[index.value] ?? null);

watch(
  () => props.category,
  () => {
    index.value = 0;
  },
);
</script>

<template>
  <template v-if="src">
    <img :src="src" :alt="alt ?? ''" loading="lazy" @error="index += 1" />
    <slot name="badge" />
  </template>
  <slot v-else name="fallback" />
</template>
