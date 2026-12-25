<script setup lang="ts">
/**
 * Prototype 08 "关键状态页 / 状态设计": offline is a page state, not an error.
 * The static client never calls a backend, so this only reports the real
 * navigator.onLine value and the downloaded snapshot; it never switches data
 * sources or invents a cache age.
 */
import { onMounted, onUnmounted, ref } from "vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import { state } from "../store";

const offline = ref(typeof navigator !== "undefined" && !navigator.onLine);
const dismissed = ref(false);
function update() {
  offline.value = !navigator.onLine;
  if (!offline.value) dismissed.value = false;
}
onMounted(() => {
  window.addEventListener("online", update);
  window.addEventListener("offline", update);
});
onUnmounted(() => {
  window.removeEventListener("online", update);
  window.removeEventListener("offline", update);
});
function showCached() {
  dismissed.value = true;
  document
    .querySelector(".map-grid, .home-content, .results-head")
    ?.scrollIntoView({ behavior: "smooth", block: "start" });
}
</script>

<template>
  <div v-if="offline && !dismissed" class="offline-banner" role="status">
    <PaIcon name="offline" size="sm" />
    <span>
      当前处于离线状态 · 显示已下载的数据快照<span v-if="state.manifest">
        （{{ state.manifest.dataset_version }}，发布于
        {{ state.manifest.published_at.slice(0, 10) }}）</span
      >
    </span>
    <button type="button" @click="showCached">查看暂存结果</button>
  </div>
</template>

<style scoped>
.offline-banner {
  flex-wrap: wrap;
  margin-top: 12px;
  line-height: 1.5;
}
.offline-banner span {
  flex: 1 1 12rem;
}
.offline-banner button {
  flex: none;
  min-height: 36px;
  padding: 6px 12px;
  border: 1px solid var(--pa-color-status-stale);
  border-radius: 8px;
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}
</style>
