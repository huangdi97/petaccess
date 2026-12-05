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

<style scoped src="./StaticNotFoundView.css"></style>
