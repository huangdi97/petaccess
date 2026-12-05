<script setup lang="ts">
/** 我的：偏好、收藏、入口。没有账号，也没有需要登录的空账户系统。 */
import { useRouter } from "vue-router";
import { savePreferences, state } from "../store";
import { ROLE_LABELS, formatTimestamp } from "../labels";
import type { QueryRole } from "../store";

const router = useRouter();
import type { CoexistencePreferences } from "@petaccess/storage-adapters";

type FlagKey = keyof CoexistencePreferences;

const flagDefs: { key: FlagKey; label: string }[] = [
  { key: "focus_animal_allowed_spaces", label: "优先看允许动物进入的空间" },
  { key: "focus_animal_restricted_spaces", label: "优先看明确限制动物进入的空间" },
  { key: "focus_observed_presence", label: "关注是否有动物出现的已核验记录" },
  { key: "focus_indoor_outdoor_zones", label: "关注室内 / 户外分区" },
  { key: "focus_ground_contact", label: "关注是否允许落地" },
  { key: "focus_management_measures", label: "关注管理措施与工作人员响应" },
  { key: "focus_freshness", label: "关注信息时效与核验状态" },
];

async function toggle(key: FlagKey): Promise<void> {
  await savePreferences({
    ...state.preferences,
    coexistence: { ...state.preferences.coexistence, [key]: !state.preferences.coexistence[key] },
  });
}
async function setRole(role: QueryRole): Promise<void> {
  await savePreferences({ ...state.preferences, query_role: role });
}
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>我的</h1>
      <p class="pa-lede">
        无需登录，没有账号。偏好与收藏只影响你自己的阅读顺序，不会变成对场所的公开评价。
      </p>
    </header>

    <section class="pa-block">
      <h2>我的共处偏好</h2>
      <label class="pa-check" v-for="flag in flagDefs" :key="flag.key">
        <input
          type="checkbox"
          :checked="state.preferences.coexistence[flag.key]"
          @change="toggle(flag.key)"
        />
        {{ flag.label }}
      </label>
      <p class="pa-fine">偏好是个人过滤与提醒的依据，不会写回公共数据，也不会生成场所评分。</p>
      <div class="pa-role-row">
        <button
          v-for="role in [
            'browse_public_facts',
            'with_animal',
            'personal_coexistence_preference',
          ] as QueryRole[]"
          :key="role"
          type="button"
          class="pa-chip"
          :class="{ 'is-on': state.preferences.query_role === role }"
          @click="setRole(role)"
        >
          {{ ROLE_LABELS[role] }}
        </button>
      </div>
    </section>

    <section class="pa-block">
      <h2>收藏（{{ state.favorites.length }}）</h2>
      <p v-if="!state.favorites.length" class="pa-empty">还没有收藏。</p>
      <ul class="pa-list">
        <li v-for="favorite in state.favorites" :key="favorite.place_id">
          <button type="button" class="pa-row" @click="router.push(`/place/${favorite.place_id}`)">
            <span class="pa-row-title">{{ favorite.place_id.slice(0, 8) }}…</span>
            <span class="pa-row-meta"
              >{{ favorite.city_id }} · {{ formatTimestamp(favorite.added_at) }}</span
            >
          </button>
        </li>
      </ul>
    </section>

    <section class="pa-block">
      <h2>更多</h2>
      <div class="pa-links">
        <button type="button" class="pa-link" @click="router.push('/data')">
          已下载数据与更新
        </button>
        <button type="button" class="pa-link" @click="router.push('/privacy')">
          隐私与我的数据
        </button>
        <button type="button" class="pa-link" @click="router.push('/about')">方法说明</button>
      </div>
      <p class="pa-fine">
        存储位置：{{ state.storageKind }}。清除浏览器数据会同时删除这些内容，且无法从服务器恢复。
      </p>
    </section>
  </section>
</template>

<style scoped>
.pa-page {
  display: flex;
  flex-direction: column;
  gap: 18px;
}
.pa-page-head h1 {
  font-size: 24px;
  margin-bottom: 6px;
}
.pa-lede,
.pa-fine,
.pa-empty,
.pa-row-meta {
  font-size: 13px;
  color: var(--pa-color-text-muted);
  line-height: 1.7;
}
.pa-block {
  border-top: 1px solid var(--pa-color-border-subtle);
  padding-top: 14px;
}
.pa-block h2 {
  font-size: 14px;
  margin-bottom: 8px;
}
.pa-check {
  display: flex;
  gap: 8px;
  align-items: center;
  font-size: 13px;
  padding: 5px 0;
}
.pa-role-row {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  margin-top: 8px;
}
.pa-chip {
  padding: 6px 10px;
  font-size: 13px;
  border: 1px solid var(--pa-color-border-subtle);
  background: transparent;
  border-radius: 2px;
}
.pa-chip.is-on {
  border-color: var(--pa-color-accent);
  color: var(--pa-color-accent);
}
.pa-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
.pa-row {
  width: 100%;
  text-align: left;
  background: none;
  border: 0;
  padding: 10px 2px;
  display: flex;
  flex-direction: column;
  gap: 2px;
  border-bottom: 1px solid var(--pa-color-border-subtle);
}
.pa-row-title {
  font-size: 14px;
}
.pa-links {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.pa-link {
  background: none;
  border: 0;
  padding: 4px 0;
  text-align: left;
  font-size: 14px;
  color: var(--pa-color-accent);
  text-decoration: underline;
}
</style>
