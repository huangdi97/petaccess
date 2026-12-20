<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { state } from "../store";
import HomeHero from "../components/HomeHero.vue";
import HomePane from "../components/HomePane.vue";
import RecentRecords from "../components/RecentRecords.vue";
import QuickEntries from "../components/QuickEntries.vue";
import SearchFilters from "../components/SearchFilters.vue";
const router = useRouter();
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
    <HomeHero :compact="!browsing" />
    <section class="home-content" :class="{ expanded: browsing }">
      <QuickEntries :compact="!browsing" />
      <SearchFilters :brief="browsing" />
      <HomePane :gallery="browsing" />
      <RecentRecords v-if="browsing" />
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
