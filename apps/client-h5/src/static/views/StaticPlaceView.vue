<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import PlaceAnswerSection from "../components/PlaceAnswerSection.vue";
import PlaceCover from "../components/PlaceCover.vue";
import ClaimRequest from "../components/ClaimRequest.vue";
import PlaceActions from "../components/PlaceActions.vue";
import PlaceAnchorNav from "../components/PlaceAnchorNav.vue";
import PlaceInfoAside from "../components/PlaceInfoAside.vue";
import PlaceDetailsSections from "../components/PlaceDetailsSections.vue";
import PlaceRealitySection from "../components/PlaceRealitySection.vue";
import DiningGuide from "../components/DiningGuide.vue";
import { openPlace, state } from "../store";
import { categoryLabel } from "../labels";

const route = useRoute();
const router = useRouter();
const bundle = computed(() => state.bundle);
const section = ref("overview");
const cityName = computed(
  () =>
    state.cities.find((city) => city.city_id === bundle.value?.place.city_id)?.display_name ??
    "未收录城市",
);

watch(
  () => route.params.id,
  (id) => {
    section.value = "overview";
    if (typeof id === "string") void openPlace(id);
  },
  { immediate: true },
);
function back(): void {
  // Only go back when this tab actually has an earlier in-app entry; a shared
  // deep link lands here with no app history and must fall back to the list.
  const state = window.history.state as { back?: string | null } | null;
  if (state?.back) router.back();
  else void router.push("/spaces");
}
function contribute(kind?: string): void {
  const place = bundle.value?.place.place_id;
  void router.push({
    path: "/contribute",
    query: { ...(place ? { place } : {}), ...(kind ? { kind } : {}) },
  });
}
</script>

<template>
  <section class="pa-page place-page">
    <p v-if="state.bundleLoading" role="status">正在读取场所数据…</p>
    <div v-else-if="state.bundleError" class="pa-empty">
      <strong>该场所未包含在当前数据包中</strong>
      <p>数据版本 {{ state.manifest?.dataset_version }}。场所可能已撤回、改名或尚未收录。</p>
      <button type="button" class="pa-secondary" @click="router.push('/spaces')">
        返回空间列表
      </button>
    </div>
    <div v-else-if="bundle" :key="bundle.place.place_id" class="place-surface">
      <button type="button" class="place-back" @click="back()">← 返回</button>
      <header class="pa-identity pa-category-band" :data-category="bundle.place.category">
        <PlaceCover :bundle="bundle" />
        <div class="place-intro">
          <div>
            <h1 class="pa-hero-title">{{ bundle.place.display_name }}</h1>
            <p class="pa-scope">
              {{ categoryLabel(bundle.place.category) }} ·
              {{ bundle.place.administrative_area_name || cityName }}
            </p>
          </div>
          <PlaceActions :place="bundle.place" />
        </div>
      </header>
      <div class="place-body">
        <PlaceAnchorNav v-model="section" />
        <div class="pa-place-grid">
          <div class="place-content">
            <PlaceAnswerSection
              v-show="section === 'overview' || section === 'spaces'"
              :bundle="bundle"
              :expanded="section === 'spaces'"
              @section="section = $event"
            />
            <DiningGuide v-if="section === 'overview' || section === 'spaces'" :bundle="bundle" />
            <PlaceRealitySection
              v-show="section === 'overview' || section === 'reality'"
              :bundle="bundle"
              :preview="section === 'overview'"
              @show="section = 'reality'"
            />
            <PlaceDetailsSections :bundle="bundle" :section="section" />
            <ClaimRequest v-show="section === 'rules'" :place-id="bundle.place.place_id" />
          </div>
          <PlaceInfoAside
            :bundle="bundle"
            :city="cityName"
            @map="router.push('/map')"
            @section="section = $event"
            @contribute="contribute"
            @claim="section = 'rules'"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped src="./StaticPlaceView.css"></style>
