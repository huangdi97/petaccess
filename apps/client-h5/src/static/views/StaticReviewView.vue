<script setup lang="ts">
/**
 * 模拟审核台 — the prototype's demo review desk. Local demonstration only: the
 * visitor and the simulated reviewer share this browser, so there is no real
 * identity or permission boundary. Marking an item handled is a local note; it
 * never changes public data.
 */
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { labelOfKind } from "@petaccess/storage-adapters";
import { state } from "../store";

const router = useRouter();
const KEY = "pa.review.handled";

function read(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}
const handled = ref<string[]>(read());
function isHandled(id: string): boolean {
  return handled.value.includes(id);
}
function toggle(id: string): void {
  handled.value = isHandled(id) ? handled.value.filter((x) => x !== id) : [...handled.value, id];
  try {
    localStorage.setItem(KEY, JSON.stringify(handled.value));
  } catch {
    /* storage full or disabled: the in-memory list still reflects the tap */
  }
}
const observations = computed(() => state.observations.length);
const drafts = computed(() =>
  state.drafts
    .filter((draft) => !!draft.visit)
    .map((draft) => ({
      id: draft.id,
      place: state.placeNames[draft.place_id] ?? "未指定地点",
      date: draft.observed_at,
      facts: (draft.visit?.facts ?? []).map((f) => ({
        id: f.id,
        label: labelOfKind(f.kind),
        answer: f.answer,
        include: f.include,
      })),
    })),
);
</script>

<template>
  <section class="pa-page">
    <h1>模拟审核台</h1>
    <p class="pa-lede">
      审核权限仅用于演示。访客与模拟审核员共用当前浏览器数据，角色切换不具备真实的身份认证或权限隔离。请勿录入真实用户或场所资料。
    </p>
    <section class="pa-block">
      <h2>模拟来件</h2>
      <p v-if="!drafts.length && !observations" class="pa-empty">这里暂时没有来件。</p>
      <p v-if="observations" class="pa-fine">
        本机个人观察 · {{ observations }} 条（仅供自己查看）
      </p>
      <ul v-if="drafts.length" class="review-list">
        <li v-for="draft in drafts" :key="draft.id">
          <strong>{{ draft.place }} · {{ draft.date }}</strong>
          <p v-for="fact in draft.facts" :key="fact.id" class="pa-fine">
            {{ fact.label }} · {{ fact.answer || "未填写" }}{{ fact.include ? "" : "（仅存本机）" }}
          </p>
          <button
            type="button"
            class="review-btn"
            :aria-pressed="isHandled(draft.id)"
            @click="toggle(draft.id)"
          >
            {{ isHandled(draft.id) ? "已标记处理（本机）" : "标记为已处理" }}
          </button>
        </li>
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

<style scoped>
.review-list {
  list-style: none;
  margin: 10px 0;
  padding: 0;
  display: grid;
  gap: 12px;
}
.review-list li {
  padding-top: 12px;
  border-top: 1px solid var(--pa-color-border-subtle);
}
.review-btn {
  margin-top: 8px;
  min-height: 44px;
  padding: 8px 14px;
  border: 1px solid var(--pa-color-accent);
  border-radius: 8px;
  background: var(--pa-color-accent-weak);
  font-size: 14px;
  color: var(--pa-color-accent);
  cursor: pointer;
}
</style>
