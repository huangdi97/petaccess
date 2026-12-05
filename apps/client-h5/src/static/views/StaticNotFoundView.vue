<script setup lang="ts">
import { useRouter } from "vue-router";
const router = useRouter();
</script>

<template>
  <section class="pa-page">
    <h1>页面不存在</h1>
    <p class="pa-lede">链接可能已经失效，或者场所已从当前数据包中撤回。</p>
    <div class="pa-actions">
      <button type="button" class="pa-secondary" @click="router.push('/')">回到发现</button>
      <button type="button" class="pa-secondary" @click="router.push('/spaces')">浏览空间</button>
    </div>
  </section>
</template>

<style scoped>
.pa-page {
  display: flex;
  flex-direction: column;
  gap: 14px;
  padding-top: 32px;
}
h1 {
  font-size: 22px;
}
.pa-lede {
  font-size: 14px;
  color: var(--pa-color-text-muted);
}
.pa-actions {
  display: flex;
  gap: 8px;
}
.pa-secondary {
  padding: 9px 14px;
  font-size: 13px;
  border: 1px solid var(--pa-color-border-subtle);
  background: var(--pa-color-bg-surface);
  border-radius: 3px;
}
</style>
