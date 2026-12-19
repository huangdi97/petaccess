<script setup lang="ts">
import { computed } from "vue";
import { diningGuide, nowIso } from "@petaccess/domain-core";
import type { PlaceBundle } from "../runtime";
import { queryAnimal } from "../store";
const props = defineProps<{ bundle: PlaceBundle }>();
const rows = computed(() =>
  diningGuide(
    queryAnimal.value,
    props.bundle.place.place_id,
    props.bundle.zones,
    props.bundle.rules,
    nowIso(),
  ),
);
</script>
<template>
  <details v-if="bundle.place.category === 'restaurant'" class="dining">
    <summary>到店用餐 · 看入口、通道和就餐区</summary>
    <p v-if="!rows.length">请选择查询对象，分别查看进入、停留与用餐规定。</p>
    <p v-for="row in rows" :key="row.id">
      <strong>{{ row.name }}</strong
      ><br />{{ row.description }}<br v-if="row.caution" />{{ row.caution }}
    </p>
    <p>
      共用入口和必经路线尚未核实。出发前可询问门店能否从室外直达座位。有条件的项目请展开规则核对。
    </p>
    <RouterLink
      :to="{ path: '/contribute', query: { place: bundle.place.place_id, kind: 'facility' } }"
      >补充入口或通道</RouterLink
    >
  </details>
</template>
<style scoped>
.dining {
  border-block: 1px solid var(--pa-color-border);
  font-size: 14px;
  line-height: 1.65;
  padding: 8px 0;
  margin: 12px 0;
}
.dining summary,
.dining a {
  color: var(--pa-color-accent);
  line-height: 44px;
  cursor: pointer;
}
</style>
