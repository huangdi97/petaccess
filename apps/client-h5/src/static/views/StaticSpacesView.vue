<script setup lang="ts">
/**
 * 搜索 — the prototype's search page: the query chip (in the compact hero),
 * a 地图 shortcut, the category/filters row, then the result list with a
 * selected-place preview card.
 */
import { useRouter } from "vue-router";
import HomeHero from "../components/HomeHero.vue";
import SearchFilters from "../components/SearchFilters.vue";
import HomePane from "../components/HomePane.vue";
import StaticOfflineNotice from "../components/StaticOfflineNotice.vue";
const router = useRouter();
</script>
<template>
  <section>
    <StaticOfflineNotice />
    <h1 class="search-title">搜索</h1>
    <HomeHero compact />
    <div class="search-actions">
      <button type="button" @click="router.push('/map')">地图</button>
    </div>
    <SearchFilters />
    <HomePane />
  </section>
</template>
<style scoped>
.search-title {
  font-size: 18px;
  margin: 0 0 8px;
}
.search-actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin: 4px 0 8px;
}
.search-actions button {
  min-height: 44px;
  padding: 8px 16px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 999px;
  background: var(--pa-color-bg-surface);
  font-size: 14px;
  color: var(--pa-color-text-primary);
  cursor: pointer;
}
</style>
