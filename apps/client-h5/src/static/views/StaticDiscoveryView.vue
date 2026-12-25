<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from "vue";
import { useRouter } from "vue-router";
import { state } from "../store";
import HomeHero from "../components/HomeHero.vue";
import HomePane from "../components/HomePane.vue";
import DesktopHomeBoard from "../components/DesktopHomeBoard.vue";
import RecentRecords from "../components/RecentRecords.vue";
import SearchFilters from "../components/SearchFilters.vue";
import StaticOfflineNotice from "../components/StaticOfflineNotice.vue";
const router = useRouter();
const media = window.matchMedia("(min-width: 1100px)");
const desktop = ref(media.matches);
function size() {
  desktop.value = media.matches;
}
onMounted(() => media.addEventListener("change", size));
onUnmounted(() => media.removeEventListener("change", size));
const browsing = computed(
  () =>
    !(
      state.searchText.trim() ||
      state.searchAreaId ||
      state.searchCategory ||
      state.observedOnly ||
      state.queryRole !== "browse_public_facts"
    ),
);
const recent = computed(() =>
  state.history.filter((h) => state.placeNames[h.place_id]).slice(0, 4),
);
</script>
<template>
  <section class="discover">
    <StaticOfflineNotice />
    <HomeHero :compact="!browsing" />
    <DesktopHomeBoard v-if="desktop && browsing" />
    <section v-else class="home-content" :class="{ expanded: browsing }">
      <SearchFilters :brief="browsing" />
      <HomePane :gallery="browsing" />
      <RecentRecords v-if="browsing" />
      <section v-if="browsing" class="pa-block explore-map">
        <div class="explore-map-head">
          <h2>按地图探索</h2>
          <button type="button" class="pa-link" @click="router.push('/map')">打开地图</button>
        </div>
        <button type="button" class="explore-map-teaser" @click="router.push('/map')">
          在地图中查看
        </button>
      </section>
      <section v-if="recent.length && browsing" class="recent">
        <h2>最近浏览</h2>
        <button
          v-for="item in recent"
          :key="item.place_id"
          @click="router.push('/place/' + item.place_id)"
        >
          {{ state.placeNames[item.place_id] }}
        </button>
      </section>
    </section>
  </section>
</template>
<style scoped src="./StaticDiscoveryView.css"></style>
