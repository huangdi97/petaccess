<script setup lang="ts">
/**
 * The place actions: favourite, share, copy, go record. Sharing and copying live
 * here because they are the same gesture with two fallbacks, and the view was
 * over the line-count gate.
 */
import { shareLink } from "../share";
import { notify } from "../store";

const props = defineProps<{ favorite: boolean; placeName: string }>();
const emit = defineEmits<{ favorite: []; records: [] }>();

async function share(): Promise<void> {
  const outcome = await shareLink({
    title: props.placeName,
    text: `${props.placeName} · 能不能带宠物进`,
    url: window.location.href,
  });
  if (outcome === "failed") notify("分享失败，请复制地址栏链接");
}

async function copy(): Promise<void> {
  const outcome = await shareLink({
    title: "",
    text: "",
    url: window.location.href,
    copyOnly: true,
  });
  notify(outcome === "copied" ? "已复制场所链接" : "复制失败，请手动复制地址栏链接");
}
</script>

<template>
  <div class="pa-place-actions">
    <button type="button" class="pa-secondary" @click="emit('favorite')">
      {{ props.favorite ? "已收藏" : "收藏" }}
    </button>
    <button type="button" class="pa-secondary" @click="share">分享</button>
    <button type="button" class="pa-secondary" @click="copy">复制链接</button>
    <button type="button" class="pa-secondary" @click="emit('records')">记录现场</button>
  </div>
</template>
