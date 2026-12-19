<script setup lang="ts">
/**
 * 分类占位图。清单在构建时生成（placeholders.generated.ts），因此这里同步解析：
 * 该类别 → park → #fallback（图标块）。任何情况都不会出现裂图。
 */
import { computed, ref } from "vue";
import { placeholderUrlFor } from "../placeholders";

const props = defineProps<{ category?: string | null; alt?: string }>();

const failed = ref(false);
const src = computed(() => (failed.value ? null : placeholderUrlFor(props.category)));
</script>

<template>
  <template v-if="src">
    <img :src="src" :alt="alt ?? ''" loading="lazy" @error="failed = true" />
    <slot name="badge" />
  </template>
  <slot v-else name="fallback" />
</template>
