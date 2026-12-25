<script setup lang="ts">
/**
 * Home hero — the prototype's 去哪里？ block: title, subtitle, search box,
 * the query condition chip (普通犬 · 进入 · 全部区域) and the fixture caption.
 * City switching and the guide live in the shell header now.
 */
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { state, runSearch } from "../store";
import { animalTitle } from "../catalog";
import { actionLabel } from "../labels";
import PaIcon from "../../components/ui/PaIcon.vue";
import QueryDialog from "./QueryDialog.vue";
defineProps<{ compact?: boolean }>();
const router = useRouter();
const dialogOpen = ref(false);
const zoneName = computed(
  () => state.bundle?.zones.find((zone) => zone.zone_id === state.zoneId)?.display_name ?? "",
);
const chipText = computed(() =>
  [animalTitle.value, actionLabel(state.action), zoneName.value || "全部区域"].join(" · "),
);
const search = computed({
  get: () => state.searchText,
  set: (text: string) => {
    void runSearch(text);
  },
});
function submit() {
  void runSearch(search.value);
  if (router.currentRoute.value.name === "discovery") void router.push("/spaces");
}
</script>
<template>
  <div class="explore" :class="{ compact: compact }">
    <div class="explore-inner">
      <h1 v-if="!compact">去哪里？</h1>
      <p v-if="!compact">去之前，先看规则与现场。</p>
      <form role="search" class="query-box" @submit.prevent="submit">
        <input
          v-model="search"
          type="search"
          placeholder="搜索场所、商圈或地址"
          aria-label="搜索场所"
        />
        <button type="submit" aria-label="搜索">搜索</button>
      </form>
      <button type="button" class="context-chip" @click="dialogOpen = true">
        <PaIcon name="sliders" :size="18" /><span>{{ chipText }}</span>
      </button>
      <button v-if="!compact" type="button" class="explore-caption" @click="router.push('/data')">
        虚构场所 · 原型体验
      </button>
    </div>
    <QueryDialog v-if="dialogOpen" @close="dialogOpen = false" />
  </div>
</template>
<style scoped src="./HomeHero.css"></style>
