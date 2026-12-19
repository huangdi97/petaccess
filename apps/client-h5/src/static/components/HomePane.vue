<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import type { PlaceRecord } from "@petaccess/static-data";
import { useRouter } from "vue-router";
import { state, runSearch, resetFilters } from "../store";
import { visiblePlaces, useSelection } from "../catalog";
import SearchResults from "./SearchResults.vue";
import SearchPreview from "./SearchPreview.vue";
import RestaurantLeads from "./RestaurantLeads.vue";
import NearbyGrid from "./NearbyGrid.vue";
defineProps<{ gallery?: boolean }>();
const router = useRouter();
const { selection, select } = useSelection();
const media = window.matchMedia("(min-width: 820px)");
const wide = ref(media.matches);
function size() {
  wide.value = media.matches;
}
onMounted(() => media.addEventListener("change", size));
onUnmounted(() => media.removeEventListener("change", size));
function choose(place: PlaceRecord) {
  if (wide.value) select(place);
  else void router.push("/place/" + place.place_id);
}
</script>
<template>
  <div class="results-head">
    <h2>
      {{ gallery ? "探索场所" : "查询结果" }}
      <small v-if="!gallery">{{ visiblePlaces.length }} 个场所</small>
    </h2>
    <button v-if="gallery" @click="router.push('/spaces')">查看全部</button>
    <button v-else @click="router.push('/map')">按区域浏览</button>
  </div>
  <p v-if="state.searching" class="quiet" role="status">正在查询…</p>
  <section v-else-if="!visiblePlaces.length" class="empty" role="status">
    <h3>
      {{ state.searchReason === "city_not_loaded" ? "当前城市数据暂不可用" : "没有符合条件的场所" }}
    </h3>
    <p>试试其他区域或查询条件。资料不足时，暂时无法判断是否允许进入。</p>
    <button
      @click="
        resetFilters();
        runSearch('');
      "
    >
      清除搜索和筛选</button
    ><RouterLink to="/contribute?kind=new">补充未收录的场所</RouterLink>
  </section>
  <NearbyGrid v-else-if="gallery" />
  <div v-else class="split">
    <SearchResults :selected="wide ? selection?.place_id : undefined" @choose="choose" />
    <SearchPreview v-if="selection && wide" :place="selection" />
  </div>
  <RestaurantLeads />
</template>
<style scoped>
.results-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin: 14px 0 10px;
}
h2 {
  margin: 0;
  font-size: 22px;
}
small,
.quiet,
p {
  font-size: 14px;
  color: var(--muted);
  font-weight: 400;
}
button {
  cursor: pointer;
  background: none;
  border: none;
  color: var(--accent);
  font-size: 14px;
  min-height: 44px;
}
.split {
  display: grid;
  gap: 20px;
  align-items: start;
}
.empty {
  background: var(--pa-color-surface);
  padding: 36px 18px;
  text-align: center;
  border-radius: 16px;
}
@media (min-width: 820px) {
  .split {
    grid-template-columns: minmax(305px, 0.85fr) minmax(0, 1.15fr);
  }
}
</style>
