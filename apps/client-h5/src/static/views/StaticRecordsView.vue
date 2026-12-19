<script setup lang="ts">
import { ref, shallowRef, watch } from "vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import { deleteDraft, deleteObservation, exportContribution, getRuntime, state } from "../store";
import { factTypeLabel, formatTimestamp } from "../labels";
import { loadPlaceBundle, type PlaceBundle } from "../runtime";
import ObservationCard from "../components/ObservationCard.vue";
import ConsentGate from "../components/ConsentGate.vue";
import ContributionWizard from "../components/ContributionWizard.vue";
import { draftLabels, stateLabels, kinds } from "../components/ContributionOptions";
import { readTermsAcceptance } from "../terms";

const accepted = ref(readTermsAcceptance() !== null);
const reviewing = ref(false);
const placeId = ref(state.bundle?.place.place_id ?? "");
const selectedPlace = shallowRef<PlaceBundle | null>(null);
const failed = ref(false);

watch(
  () => state.cityId,
  () => {
    placeId.value = "";
    reviewing.value = false;
  },
);
watch(
  placeId,
  async (id, _, onCleanup) => {
    let active = true;
    onCleanup(() => {
      active = false;
    });
    selectedPlace.value = null;
    failed.value = false;
    if (!id) return;
    try {
      const bundle =
        state.bundle?.place.place_id === id
          ? state.bundle
          : await loadPlaceBundle(getRuntime(), id);
      if (active) selectedPlace.value = bundle;
    } catch {
      if (active) failed.value = true;
    }
  },
  { immediate: true },
);

function observationLabel(type: string) {
  return kinds.find((item) => item.fact === type)?.title ?? factTypeLabel(type);
}
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>旧版记录与导出</h1>
      <p>记录亲眼所见，内容先保存在本机。</p>
    </header>
    <div class="pa-workspace">
      <ContributionWizard
        :key="state.cityId ?? ''"
        v-model:place-id="placeId"
        v-model:reviewing="reviewing"
        :accepted="accepted"
        @accept="accepted = true"
      />
      <aside class="pa-archive" aria-label="记录与草稿">
        <section>
          <h2><PaIcon name="shield" />本机记录</h2>
          <p>导出仅生成文件，不会自动上传。请先核对内容，移除可识别个人的信息。</p>
          <ConsentGate v-if="!accepted && !reviewing" :accepted="false" @accept="accepted = true" />
          <details :open="state.observations.length > 0">
            <summary>
              私人观察 <span>{{ state.observations.length }}</span>
            </summary>
            <p v-if="!state.observations.length">
              选择「记录现场情况」后，保存的内容会出现在这里。
            </p>
            <ul v-else>
              <li v-for="item in state.observations" :key="item.id">
                <ObservationCard
                  v-if="accepted"
                  :item="{ ...item, fact_type: observationLabel(item.fact_type) }"
                  :place-name="state.placeNames[item.place_id] ?? null"
                  @delete="deleteObservation"
                />
                <template v-else>
                  <b
                    >{{ observationLabel(item.fact_type) }} ·
                    {{ formatTimestamp(item.observed_at) }}</b
                  >
                  <p>{{ item.note }}</p>
                  <button type="button" class="pa-link" @click="deleteObservation(item.id)">
                    删除
                  </button>
                </template>
              </li>
            </ul>
          </details>
          <details :open="state.drafts.filter((d) => !d.visit).length > 0">
            <summary>
              贡献草稿 <span>{{ state.drafts.filter((d) => !d.visit).length }}</span>
            </summary>
            <p v-if="!state.drafts.filter((d) => !d.visit).length">
              规则、设施和纠错等草稿会保存在这里。
            </p>
            <ul v-else>
              <li v-for="draft in state.drafts.filter((d) => !d.visit)" :key="draft.id">
                <b>{{ draftLabels[draft.kind] ?? "其他草稿" }}</b>
                <span>{{ stateLabels[draft.state] ?? "状态未知" }}</span>
                <p>
                  {{ state.placeNames[draft.place_id] ?? "当前城市未收录该场所" }} ·
                  {{ draft.observed_at || formatTimestamp(draft.created_at) }}
                </p>
                <p v-if="draft.fields.note">{{ draft.fields.note }}</p>
                <p v-if="draft.source_url">{{ draft.source_url }}</p>
                <button
                  type="button"
                  class="pa-link"
                  :disabled="!accepted"
                  @click="exportContribution(draft.id)"
                >
                  导出草稿
                </button>
                <button type="button" class="pa-link" @click="deleteDraft(draft.id)">删除</button>
              </li>
            </ul>
          </details>
        </section>
        <section>
          <h2><PaIcon name="clock" />已发布的现场记录</h2>
          <p v-if="failed">加载失败，请重新选择场所。</p>
          <p v-else-if="!selectedPlace">选择场所后，可以在这里对照公开记录。</p>
          <template v-else>
            <router-link :to="'/place/' + selectedPlace.place.place_id">{{
              selectedPlace.place.display_name
            }}</router-link>
            <p v-if="!selectedPlace.reality.length">暂无公开记录，无法据此判断现场是否有动物。</p>
            <ul v-else>
              <li v-for="record in selectedPlace.reality" :key="record.reality_id">
                <b>{{ record.summary || factTypeLabel(record.fact_type) }}</b>
                <p>观察于 {{ formatTimestamp(record.observed_at) }}</p>
                <p>
                  {{
                    record.verified_at
                      ? "核验于 " + formatTimestamp(record.verified_at)
                      : "核验时间未记录"
                  }}
                </p>
              </li>
            </ul>
          </template>
        </section>
      </aside>
    </div>
  </section>
</template>

<style scoped src="./StaticRecordsView.css"></style>
