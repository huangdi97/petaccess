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
import PlaceCover from "../components/PlaceCover.vue";
import ClaimRequest from "../components/ClaimRequest.vue";
import PlaceActions from "../components/PlaceActions.vue";
import PlaceAnchorNav from "../components/PlaceAnchorNav.vue";
import PlaceInfoAside from "../components/PlaceInfoAside.vue";
import PlaceDetailsSections from "../components/PlaceDetailsSections.vue";
import PlaceRealitySection from "../components/PlaceRealitySection.vue";
import {
  isFavorite,
  openPlace,
  setAction,
  setQueryRole,
  setZone,
  state,
  toggleFavorite,
  type QueryRole,
} from "../store";
import { actionLabel, categoryLabel, effectLabel, formatTimestamp, ROLE_LABELS } from "../labels";

const route = useRoute();
const router = useRouter();

const bundle = computed(() => state.bundle);
/** The manifest holds the readable city name; the place only carries the id. */
const cityName = computed(
  () =>
    state.cities.find((city) => city.city_id === bundle.value?.place.city_id)?.display_name ??
    bundle.value?.place.city_id ??
    "未收录城市",
);
const actions = RULE_ACTIONS.map((value) => ({ value, label: actionLabel(value) }));
const roles: QueryRole[] = [
  "browse_public_facts",
  "with_animal",
  "personal_coexistence_preference",
];

/**
 * The header image: a cover, never evidence. A picture proves nothing about access
 * unless it is bound to a rule or an observation, so the two are kept apart.
 */
const cover = computed(() => bundle.value?.media.find((item) => item.role === "cover") ?? null);
const coverSource = computed(() => {
  const item = cover.value;
  if (!item) return null;
  return bundle.value?.sources.find((source) => source.source_id === item.source_id) ?? null;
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
      <header class="pa-identity pa-category-band" :data-category="bundle.place.category">
        <p class="pa-eyebrow">
          <span class="pa-chip" :data-category="bundle.place.category">
            <PlaceTypeGlyph :place-type="bundle.place.category" size="sm" />
            {{ categoryLabel(bundle.place.category) }}
          </span>
        </p>
        <h1 v-if="!cover">{{ bundle.place.display_name }}</h1>
        <PlaceCover :cover="cover" :source="coverSource" :place="bundle.place">
          <template #title>
            <h1 class="pa-hero-title">{{ bundle.place.display_name }}</h1>
          </template>
        </PlaceCover>
        <p v-if="bundle.place.aliases.length" class="pa-alias">
          别名：{{ bundle.place.aliases.join(" · ") }}
        </p>
        <dl class="pa-meta">
          <div>
            <dt>城市 / 区域</dt>
            <dd>{{ cityName }} / {{ bundle.place.administrative_area_name ?? "未收录" }}</dd>
          </div>
          <div>
            <dt>地址</dt>
            <dd>{{ bundle.place.address ?? "未收录" }}</dd>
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
        <div
          class="pa-sticky-bar"
          :data-effect="state.answer?.normative_result.effect ?? 'neutral'"
        >
          <span class="pa-sticky-name">{{ bundle.place.display_name }}</span>
          <span class="pa-sticky-effect">
            {{ state.answer ? effectLabel(state.answer.normative_result.effect) : "未指定语境" }}
          </span>
        </div>

        <PlaceAnchorNav />

        <PlaceActions
          :favorite="isFavorite(bundle.place.place_id)"
          :place-name="bundle.place.display_name"
          @favorite="toggleFavoriteHere"
          @records="router.push('/records')"
        />
      </header>

      <div class="pa-place-grid">
        <div class="pa-place-main">
          <section id="q-verdict" class="pa-question">
            <h2>能不能进</h2>
            <PlaceAnswerSection />
          </section>

          <section id="q-context" class="pa-block">
            <h2>你的情况</h2>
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
          </section>

          <PlaceRealitySection :bundle="bundle" />

          <PlaceDetailsSections :bundle="bundle" />

          <ClaimRequest :place-id="bundle.place.place_id" />
        </div>
        <PlaceInfoAside :bundle="bundle" @map="router.push('/map')" />
      </div>
    </template>
  </section>
</template>

<style scoped src="./StaticPlaceView.css"></style>
