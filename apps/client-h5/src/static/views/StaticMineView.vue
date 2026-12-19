<script setup lang="ts">
/** 我的：偏好、收藏、入口。没有账号，也没有需要登录的空账户系统。 */
import { useRouter } from "vue-router";
import { savePreferences, state } from "../store";
import { ROLE_LABELS, formatTimestamp } from "../labels";
import type { QueryRole } from "../store";

const router = useRouter();
import type { CoexistencePreferences } from "@petaccess/storage-adapters";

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
    <RouterLink to="/contribute?tab=mine">我的记录与审核回执 →</RouterLink>
    <header class="pa-page-head">
      <h1>我的</h1>
      <p class="pa-lede">
        无需登录，没有账号。偏好与收藏只影响你自己的阅读顺序，不会变成对场所的公开评价。
      </p>
    </header>

    <section class="pa-block">
      <h2>我的宠物</h2>
      <p v-if="state.pets.length === 0" class="pa-empty">
        还没有档案。填写体重、肩高后，区域级规则会给出更具体的判断；不填也能查公共事实。
      </p>
      <ul v-else class="pa-list-plain">
        <li v-for="pet in state.pets" :key="pet.id">
          {{ pet.name }} · {{ pet.weight_kg }} kg
          <template v-if="pet.shoulder_height_cm"> · 肩高 {{ pet.shoulder_height_cm }} cm</template>
        </li>
      </ul>
      <button type="button" class="pa-secondary" @click="router.push('/pets')">
        {{ state.pets.length ? "管理档案" : "新建档案" }}
      </button>
    </section>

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
      <h2>收藏（{{ state.favorites.length }}）</h2>
      <p v-if="!state.favorites.length" class="pa-empty">还没有收藏。</p>
      <ul class="pa-list">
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

    <section class="pa-block">
      <h2>资料与说明</h2>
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

<style scoped src="./StaticMineView.css"></style>
