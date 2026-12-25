<script setup lang="ts">
/**
 * 我的空间 — the prototype's account-free space: four counters (收藏 / 关注 /
 * 最近查看 / 宠物档案), then the menu (记录与回执 · 消息 · 查询偏好 · 认领 ·
 * 模拟审核台 · 协议与说明 · 清空 · 导出). Everything stays in this browser.
 */
import { computed, ref } from "vue";
import { useRouter } from "vue-router";
import { savePreferences, state, clearPersonal, exportPersonal, notify } from "../store";
import { followedPlaces } from "../follows";
import { ROLE_LABELS, formatTimestamp } from "../labels";
import type { QueryRole } from "../store";
import QueryDialog from "../components/QueryDialog.vue";
import type { CoexistencePreferences } from "@petaccess/storage-adapters";

const router = useRouter();
const prefsOpen = ref(false);

type FlagKey = keyof CoexistencePreferences;
const roles = ["browse_public_facts", "with_animal", "personal_coexistence_preference"] as const;
const flagDefs: { key: FlagKey; label: string }[] = [
  { key: "focus_animal_allowed_spaces", label: "优先看允许动物进入的空间" },
  { key: "focus_animal_restricted_spaces", label: "优先看明确限制动物进入的空间" },
  { key: "focus_observed_presence", label: "关注是否有动物出现的已核验记录" },
  { key: "focus_indoor_outdoor_zones", label: "关注室内 / 户外分区" },
  { key: "focus_ground_contact", label: "关注是否允许落地" },
  { key: "focus_management_measures", label: "关注管理措施与工作人员响应" },
  { key: "focus_freshness", label: "关注信息时效与核验状态" },
];

const recent = computed(() =>
  state.history.filter((h) => state.placeNames[h.place_id]).slice(0, 6),
);

async function toggle(key: FlagKey): Promise<void> {
  await savePreferences({
    ...state.preferences,
    coexistence: { ...state.preferences.coexistence, [key]: !state.preferences.coexistence[key] },
  });
}
async function setRole(role: QueryRole): Promise<void> {
  await savePreferences({ ...state.preferences, query_role: role });
}
async function clearAll(): Promise<void> {
  if (!window.confirm("撤销本浏览器中的全部体验操作，包括记录、档案和收藏。继续？")) return;
  await clearPersonal();
  notify("已清空本机体验数据");
}
async function backup(): Promise<void> {
  await exportPersonal();
  notify("已导出本机个人备份");
}
</script>

<template>
  <section class="pa-page mine">
    <header class="mine-head">
      <h1>我的空间</h1>
      <p class="mine-sub">本机访客 · 数据仅保留在当前浏览器</p>
    </header>

    <div class="mine-counters">
      <a href="#favorites"
        ><strong>{{ state.favorites.length }}</strong
        ><span>收藏</span></a
      >
      <a href="#follows"
        ><strong>{{ followedPlaces.length }}</strong
        ><span>关注</span></a
      >
      <a href="#recent"
        ><strong>{{ recent.length }}</strong
        ><span>最近查看</span></a
      >
      <button type="button" @click="router.push('/pets')">
        <strong>{{ state.pets.length }}</strong
        ><span>宠物档案</span>
      </button>
    </div>

    <nav class="mine-menu" aria-label="我的空间菜单">
      <button type="button" @click="router.push('/contribute?tab=mine')">我的记录与回执</button>
      <button type="button" @click="router.push('/messages')">消息与关注更新</button>
      <button type="button" @click="prefsOpen = true">查询偏好</button>
      <button type="button" @click="router.push('/claim')">管理方认领与声明</button>
      <button type="button" @click="router.push('/review')">模拟审核台</button>
      <button type="button" @click="router.push('/terms')">用户协议与隐私</button>
      <button type="button" @click="router.push('/about')">原型体验说明</button>
      <button type="button" @click="backup">导出本机个人备份</button>
      <button type="button" @click="clearAll">清空体验数据</button>
    </nav>

    <section id="favorites" class="pa-block">
      <h2>收藏（{{ state.favorites.length }}）</h2>
      <p v-if="!state.favorites.length" class="pa-empty">还没有收藏的场所。</p>
      <ul v-else class="pa-list">
        <li v-for="favorite in state.favorites" :key="favorite.place_id">
          <button type="button" class="pa-row" @click="router.push(`/place/${favorite.place_id}`)">
            <span class="pa-row-title">
              {{ state.placeNames[favorite.place_id] ?? "该场所未包含在当前数据包中" }}
            </span>
            <span class="pa-row-meta"
              >{{ favorite.city_id }} · {{ formatTimestamp(favorite.added_at) }}</span
            >
          </button>
        </li>
      </ul>
    </section>

    <section id="follows" class="pa-block">
      <h2>关注（{{ followedPlaces.length }}）</h2>
      <p v-if="!followedPlaces.length" class="pa-empty">
        在场所详情点关注，最新现场会出现在消息中心。仅在本机展示。
      </p>
      <ul v-else class="pa-list">
        <li v-for="id in followedPlaces" :key="id">
          <button type="button" class="pa-row" @click="router.push(`/place/${id}`)">
            <span class="pa-row-title">{{ state.placeNames[id] ?? id }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section id="recent" class="pa-block">
      <h2>最近查看</h2>
      <p v-if="!recent.length" class="pa-empty">暂无浏览历史</p>
      <ul v-else class="pa-list">
        <li v-for="item in recent" :key="item.place_id">
          <button type="button" class="pa-row" @click="router.push(`/place/${item.place_id}`)">
            <span class="pa-row-title">{{ state.placeNames[item.place_id] }}</span>
          </button>
        </li>
      </ul>
    </section>

    <section id="prefs" class="pa-block">
      <h2>共处偏好</h2>
      <label class="pa-check" v-for="flag in flagDefs" :key="flag.key">
        <input
          type="checkbox"
          :checked="state.preferences.coexistence[flag.key]"
          @change="toggle(flag.key)"
        />
        {{ flag.label }}
      </label>
      <p class="pa-fine">偏好是个人过滤与提醒的依据，不会写回公共数据，也不会生成场所评分。</p>
      <label class="pa-field">
        <span>我平时怎么看</span>
        <select
          :value="state.preferences.query_role"
          @change="setRole(($event.target as HTMLSelectElement).value as QueryRole)"
        >
          <option v-for="role in roles" :key="role" :value="role">{{ ROLE_LABELS[role] }}</option>
        </select>
      </label>
    </section>

    <section class="pa-block">
      <h2>我与公共数据</h2>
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
        无需登录，没有账号。偏好与收藏只影响你自己的阅读顺序，不会变成对场所的公开评价。存储位置：{{
          state.storageKind
        }}。
      </p>
    </section>

    <QueryDialog v-if="prefsOpen" @close="prefsOpen = false" />
  </section>
</template>

<style scoped src="./StaticMineView.css"></style>
