<script setup lang="ts">
/**
 * 消息中心 — mirrors the prototype: 投稿回执 (links to 我的记录) and
 * 关注动态 (followed places publish their newest on-site record).
 * Everything lives in this browser only; nothing is pushed from a server.
 */
import { computed } from "vue";
import { useRouter } from "vue-router";
import { state } from "../store";

const router = useRouter();
const receipts = computed(() => state.drafts.filter((d) => !!d.visit).length);
</script>

<template>
  <section class="messages">
    <h1>消息中心</h1>

    <div class="messages-tabs" role="tablist" aria-label="消息分类">
      <button type="button" role="tab" aria-selected="true" class="is-active">投稿回执</button>
      <button type="button" role="tab" aria-selected="false" @click="router.push('/contribute')">
        我的记录
      </button>
    </div>

    <div class="messages-block">
      <p class="messages-hint">审核后，分项处理通知会出现在这里。</p>
      <p v-if="receipts > 0" class="messages-count">本机有 {{ receipts }} 条记录等待处理。</p>
      <button type="button" class="messages-link" @click="router.push('/contribute')">
        去我的记录
      </button>
    </div>

    <h2>关注动态</h2>
    <div class="messages-block">
      <p class="messages-hint">在场所详情点关注，可在此查看最新现场。仅在本机展示。</p>
      <p class="messages-empty">暂无更新</p>
    </div>
  </section>
</template>

<style scoped>
h1 {
  font-size: 24px;
  margin: 0 0 12px;
}
h2 {
  font-size: 18px;
  margin: 24px 0 10px;
}
.messages-tabs {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.messages-tabs button {
  min-height: 44px;
  padding: 8px 16px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 999px;
  background: var(--pa-color-bg-surface);
  font-size: 14px;
  color: var(--pa-color-text-muted);
  cursor: pointer;
}
.messages-tabs button.is-active {
  border-color: var(--pa-color-accent);
  background: var(--pa-color-accent-weak);
  color: var(--pa-color-accent);
  font-weight: 600;
}
.messages-block {
  padding: 14px 16px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 12px;
  background: var(--pa-color-bg-surface);
}
.messages-hint {
  margin: 0;
  font-size: 14px;
  line-height: 1.6;
  color: var(--pa-color-text-muted);
}
.messages-count,
.messages-empty {
  margin: 8px 0 0;
  font-size: 14px;
  color: var(--pa-color-text-primary);
}
.messages-link {
  margin-top: 10px;
  min-height: 44px;
  padding: 8px 16px;
  border: 1px solid var(--pa-color-accent);
  border-radius: 8px;
  background: var(--pa-color-accent-weak);
  font-size: 14px;
  color: var(--pa-color-accent);
  cursor: pointer;
}
</style>
