<script setup lang="ts">
import HomeHero from "../components/HomeHero.vue";
import SearchFilters from "../components/SearchFilters.vue";
import HomePane from "../components/HomePane.vue";
</script>
<template>
  <section>
    <h1>查找场所</h1>
    <HomeHero compact /><SearchFilters /><HomePane />
  </section>
</template>
<style scoped>
h1 {
  font-size: 24px;
  margin: 0 0 16px;
}
</style>
