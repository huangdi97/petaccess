<script setup lang="ts">
/**
 * 消息中心 — mirrors the prototype: 投稿回执 (links to 我的记录) and
 * 关注动态 (the newest published on-site record of each followed place).
 * Everything is read from this browser's own data; nothing is pushed.
 */
import { computed } from "vue";
import { useRouter } from "vue-router";
import { state } from "../store";
import { followedPlaces } from "../follows";

const router = useRouter();
const receipts = computed(() => state.drafts.filter((d) => !!d.visit).length);
const updates = computed(() =>
  followedPlaces.value
    .map((placeId) => {
      const latest = (state.catalog?.reality ?? [])
        .filter((record) => record.place_id === placeId)
        .sort((a, b) => (a.observed_at < b.observed_at ? 1 : -1))[0];
      return {
        placeId,
        name: state.placeNames[placeId] ?? "已关注场所",
        date: latest?.observed_at.slice(0, 10) ?? "",
        summary: latest?.summary ?? "",
      };
    })
    .sort((a, b) => (a.date < b.date ? 1 : -1)),
);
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
      <p v-if="!updates.length" class="messages-empty">暂无更新</p>
      <ul v-else class="messages-list">
        <li v-for="item in updates" :key="item.placeId">
          <button
            type="button"
            class="messages-link"
            @click="router.push('/place/' + item.placeId)"
          >
            {{ item.name }}
          </button>
          <p v-if="item.summary" class="messages-hint">{{ item.date }} · {{ item.summary }}</p>
          <p v-else class="messages-hint">暂无已发布的现场记录</p>
        </li>
      </ul>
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
.messages-list {
  list-style: none;
  margin: 8px 0 0;
  padding: 0;
  display: grid;
  gap: 10px;
}
.messages-list li {
  padding-top: 10px;
  border-top: 1px solid var(--pa-color-border-subtle);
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
