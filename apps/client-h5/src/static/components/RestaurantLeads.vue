<script setup lang="ts">
import { computed, ref } from "vue";
import { leads, amap } from "@petaccess/storage-adapters";
import { state } from "../store";
const term = ref("");
const items = computed(() =>
  leads.filter((l) => (l.name + l.site).toLowerCase().includes(term.value.trim().toLowerCase())),
);
</script>
<template>
  <details v-if="state.cityId === 'shenzhen'" class="leads">
    <summary>深圳餐厅核实清单 · {{ leads.length }} 条线索</summary>
    <p>名录仅提供查找线索。分店、营业情况和准入规则待核实。点高德时将向外部地图发送店名与片区。</p>
    <input v-model="term" type="search" aria-label="筛选餐厅线索" placeholder="输入餐厅或商圈" />
    <article v-for="l in items" :key="l.id">
      <strong>{{ l.name }} · {{ l.site }}</strong>
      <a :href="l.url" rel="noreferrer" target="_blank">名录</a>
      <a :href="amap.search('深圳', l.site + ' ' + l.name)" target="_blank" rel="noreferrer"
        >高德搜索</a
      >
      <RouterLink :to="{ path: '/contribute', query: { lead: l.id } }">补充线索</RouterLink>
    </article>
    <RouterLink to="/contribute?kind=new">找不到分店？新增场所</RouterLink>
  </details>
</template>
<style scoped>
.leads {
  padding: 14px 0;
  font-size: 14px;
  line-height: 1.7;
  grid-column: 1/-1;
}
summary,
a {
  cursor: pointer;
  color: var(--pa-color-accent);
  line-height: 44px;
}
article {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--pa-color-border);
}
strong {
  margin-right: auto;
}
input {
  min-height: 44px;
  border-radius: 10px;
  border: 1px solid var(--pa-color-border);
  padding: 0 12px;
  width: min(360px, 100%);
}
</style>
