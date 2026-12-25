<script setup lang="ts">
/**
 * 模拟审核台 — the prototype's demo review desk. It is a local demonstration
 * only: the visitor and the simulated reviewer share this browser, so there is
 * no real identity or permission boundary. Never enter real people or places.
 */
import { computed } from "vue";
import { useRouter } from "vue-router";
import { state } from "../store";

const router = useRouter();
const drafts = computed(() => state.drafts.filter((d) => !!d.visit).length);
const observations = computed(() => state.observations.length);
</script>

<template>
  <section class="pa-page">
    <h1>模拟审核台</h1>
    <p class="pa-lede">
      审核权限仅用于演示。访客与模拟审核员共用当前浏览器数据，角色切换不具备真实的身份认证或权限隔离。请勿录入真实用户或场所资料。
    </p>
    <section class="pa-block">
      <h2>模拟来件</h2>
      <p v-if="drafts === 0 && observations === 0" class="pa-empty">这里暂时没有来件。</p>
      <ul v-else class="pa-list-plain">
        <li v-if="drafts">待处理投稿回执 · {{ drafts }} 条</li>
        <li v-if="observations">本机个人观察 · {{ observations }} 条</li>
      </ul>
      <button type="button" class="pa-secondary" @click="router.push('/contribute?tab=mine')">
        去我的记录
      </button>
    </section>
    <p class="pa-fine">
      审核只发生在这台设备上；真正的发布仍要走维护者命令与具名审核人，页面不会自动改变任何公共数据。
    </p>
  </section>
</template>
