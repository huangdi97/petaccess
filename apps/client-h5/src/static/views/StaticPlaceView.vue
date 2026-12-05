<script setup lang="ts">
/**
 * 场所详情：身份 → 查询语境 → 个体判断 → 公开事实（规则/现场/设施/来源）。
 * 页面不做规则计算：判断来自 domain-core，本页只呈现它和它的依据。
 */
import { computed, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { RULE_ACTIONS, type RuleAction } from "@petaccess/domain-core";
import PlaceAnswerSection from "../components/PlaceAnswerSection.vue";
import PlaceTypeGlyph from "../../components/domain/PlaceTypeGlyph.vue";
import SpatialSketch from "../components/SpatialSketch.vue";
import { datasetFileUrl } from "../runtime.ts";
import PlaceDetailsSections from "../components/PlaceDetailsSections.vue";
import {
  isFavorite,
  notify,
  openPlace,
  setAction,
  setQueryRole,
  setZone,
  state,
  toggleFavorite,
  type QueryRole,
} from "../store";
import { actionLabel, categoryLabel, formatTimestamp, ROLE_LABELS } from "../labels";

const route = useRoute();
const router = useRouter();

const bundle = computed(() => state.bundle);
const actions = RULE_ACTIONS.map((value) => ({ value, label: actionLabel(value) }));
const roles: QueryRole[] = [
  "browse_public_facts",
  "with_animal",
  "personal_coexistence_preference",
];

async function copyLink(): Promise<void> {
  try {
    await navigator.clipboard.writeText(window.location.href);
    notify("已复制场所链接");
  } catch {
    notify("复制失败，请手动复制地址栏链接");
  }
}

/** The source a published picture came from, so the picture can be traced back. */
const mediaSource = computed(() => {
  const first = bundle.value?.media[0];
  if (!first) return null;
  return bundle.value?.sources.find((source) => source.source_id === first.source_id) ?? null;
});

async function toggleFavoriteHere(): Promise<void> {
  const placeId = bundle.value?.place.place_id;
  if (placeId) await toggleFavorite(placeId);
}

watch(
  () => route.params.id,
  (id) => {
    if (typeof id === "string") void openPlace(id);
  },
  { immediate: true },
);
</script>

<template>
  <section class="pa-page">
    <p v-if="state.bundleLoading" class="pa-note">正在读取场所数据…</p>
    <div v-else-if="state.bundleError" class="pa-empty">
      <strong>该场所未包含在当前数据包中</strong>
      <p class="pa-fine">
        数据版本 {{ state.manifest?.dataset_version }}。场所可能已撤回、改名或尚未收录。
      </p>
      <button type="button" class="pa-secondary" @click="router.push('/spaces')">
        返回空间列表
      </button>
    </div>

    <template v-else-if="bundle">
      <header class="pa-identity">
        <p class="pa-eyebrow">
          <PlaceTypeGlyph :place-type="bundle.place.category" size="sm" />
          {{ categoryLabel(bundle.place.category) }}
        </p>
        <h1>{{ bundle.place.display_name }}</h1>
        <figure v-if="bundle.media.length > 0" class="pa-media">
          <img
            :src="datasetFileUrl(bundle.media[0].url)"
            :alt="bundle.media[0].caption"
            loading="lazy"
          />
          <figcaption>
            {{ bundle.media[0].caption }}
            <span class="pa-media-rights">已审核 · {{ bundle.media[0].rights }}</span>
          </figcaption>
          <p v-if="mediaSource?.url" class="pa-media-source">
            图片来源：{{ mediaSource.title }}
            <a :href="mediaSource.url" target="_blank" rel="noopener noreferrer">打开原始来源</a>
          </p>
          <p v-else class="pa-media-source">
            来源：{{ mediaSource?.title ?? "未收录" }}（无公开链接）
          </p>
        </figure>
        <template v-else>
          <SpatialSketch
            :location="bundle.place.location"
            :label="bundle.place.administrative_area_name ?? bundle.place.display_name"
            variant="place"
            :height="150"
          />
          <p class="pa-sketch-note">
            简化位置示意，非真实地图。不提供路线、导航与比例尺；只有坐标可信时才显示直线距离。
          </p>
        </template>
        <p v-if="bundle.place.aliases.length" class="pa-alias">
          别名：{{ bundle.place.aliases.join(" · ") }}
        </p>
        <dl class="pa-meta">
          <div>
            <dt>城市 / 区域</dt>
            <dd>
              {{ bundle.place.city_id }} / {{ bundle.place.administrative_area_name ?? "未收录" }}
            </dd>
          </div>
          <div>
            <dt>地址</dt>
            <dd>{{ bundle.place.address ?? "未收录" }}</dd>
          </div>
          <div>
            <dt>坐标</dt>
            <dd>
              {{
                bundle.place.location
                  ? `${bundle.place.location.lat}, ${bundle.place.location.lng}（来源：${bundle.place.coordinate_source}）`
                  : "未收录坐标"
              }}
            </dd>
          </div>
          <div>
            <dt>场所状态</dt>
            <dd>{{ bundle.place.lifecycle_status }}</dd>
          </div>
          <div>
            <dt>数据更新时间</dt>
            <dd>{{ formatTimestamp(bundle.place.updated_at) }}</dd>
          </div>
        </dl>
        <div class="pa-place-actions">
          <button type="button" class="pa-secondary" @click="toggleFavoriteHere">
            {{ isFavorite(bundle.place.place_id) ? "已收藏" : "收藏" }}
          </button>
          <button type="button" class="pa-secondary" @click="copyLink">复制链接</button>
          <button type="button" class="pa-secondary" @click="router.push('/records')">
            记录现场
          </button>
        </div>
      </header>

      <section class="pa-block">
        <h2>查询语境</h2>
        <div class="pa-controls">
          <label class="pa-field">
            <span>我的角色</span>
            <select
              :value="state.queryRole"
              @change="setQueryRole(($event.target as HTMLSelectElement).value as QueryRole)"
            >
              <option v-for="role in roles" :key="role" :value="role">
                {{ ROLE_LABELS[role] }}
              </option>
            </select>
          </label>
          <label class="pa-field">
            <span>打算做什么</span>
            <select
              :value="state.action"
              @change="setAction(($event.target as HTMLSelectElement).value as RuleAction)"
            >
              <option v-for="entry in actions" :key="entry.value" :value="entry.value">
                {{ entry.label }}
              </option>
            </select>
          </label>
          <label class="pa-field">
            <span>区域</span>
            <select
              :value="state.zoneId ?? ''"
              @change="setZone(($event.target as HTMLSelectElement).value || null)"
            >
              <option value="">整个场所</option>
              <option v-for="zone in bundle.zones" :key="zone.zone_id" :value="zone.zone_id">
                {{ zone.display_name }}
              </option>
            </select>
          </label>
        </div>
        <p class="pa-fine">
          「整个场所」不会把区域级规则读成场所结论；区域级规则只在指定该区域时生效。
        </p>
      </section>

      <PlaceAnswerSection />

      <PlaceDetailsSections :bundle="bundle" />
    </template>
  </section>
</template>

<style scoped src="./StaticPlaceView.css"></style>
