<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { state, setCity, runSearch } from "../store";
import { currentCity, animalTitle } from "../catalog";
import { actionLabel } from "../labels";
import PaIcon from "../../components/ui/PaIcon.vue";
import SearchContext from "./SearchContext.vue";
defineProps<{ compact?: boolean }>();
const router = useRouter();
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
    <div class="explore-top">
      <label class="city-choice">
        <PaIcon name="location" :size="17" />{{ currentCity }}
        <select
          aria-label="城市"
          :value="state.cityId ?? ''"
          @change="setCity(($event.target as HTMLSelectElement).value)"
        >
          <option v-for="city in state.cities" :key="city.city_id" :value="city.city_id">
            {{ city.display_name }} · {{ city.place_count }} 个场所
          </option>
        </select>
      </label>
      <button
        v-if="!compact"
        class="guide"
        aria-label="查看查询说明"
        @click="router.push('/about')"
      >
        <PaIcon name="info" :size="20" />
      </button>
    </div>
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
        <button type="submit" aria-label="搜索"><PaIcon name="search" :size="22" /></button>
      </form>
      <details class="context-select">
        <summary>
          <PaIcon name="sliders" :size="18" /><b>{{ animalTitle }}</b> ·
          {{ actionLabel(state.action) }}<span>修改</span>
        </summary>
        <SearchContext />
      </details>
    </div>
  </div>
</template>
<style scoped src="./HomeHero.css"></style>
