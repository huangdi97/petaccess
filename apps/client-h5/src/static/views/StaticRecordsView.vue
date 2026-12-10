<script setup lang="ts">
/**
 * 贡献：公开已核验事实 / 本设备私人观察 / 贡献草稿，三者严格分区。
 * New entries go through the four-step wizard; this page keeps the lists and the
 * consent gate, and no longer carries the two long forms it used to duplicate.
 */
import { computed, ref } from "vue";
import { deleteDraft, deleteObservation, exportContribution, state } from "../store";
import { formatTimestamp, draftKindLabel, draftStateLabel } from "../labels";
import ObservationCard from "../components/ObservationCard.vue";
import ConsentGate from "../components/ConsentGate.vue";
import PublicRecordList from "../components/PublicRecordList.vue";
import ContributionWizard from "../components/ContributionWizard.vue";
import { readTermsAcceptance } from "../terms";

const termsAccepted = ref(readTermsAcceptance() !== null);
const publicReality = computed(() => state.bundle?.reality ?? []);
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>贡献</h1>
      <p class="pa-lede">
        公开已核验事实、你自己的本地观察、以及尚未提交的贡献草稿，是三种不同的东西。
      </p>
    </header>

    <ContributionWizard />

    <PublicRecordList :records="publicReality" />

    <section class="pa-block">
      <h2>本设备私人观察</h2>
      <p class="pa-fine">只保存在这台设备上，不会上传，也不会自动变成公开记录。</p>
      <ConsentGate :accepted="termsAccepted" @accept="termsAccepted = true" />

      <ul class="pa-list">
        <li v-for="item in state.observations" :key="item.id">
          <ObservationCard
            :item="item"
            :place-name="state.placeNames[item.place_id] ?? null"
            @delete="deleteObservation"
          />
        </li>
      </ul>
    </section>

    <section class="pa-block">
      <h2>贡献草稿</h2>
      <p class="pa-fine">
        草稿保存在本设备。导出只是把文件交给你，**不代表已经送达维护者，更不代表已发布**。
      </p>

      <ul class="pa-list">
        <li v-for="draft in state.drafts" :key="draft.id">
          <div class="pa-item">
            <p class="pa-item-head">
              <span class="pa-badge">{{ draftStateLabel(draft.state) }}</span>
              {{ draftKindLabel(draft.kind) }}
            </p>
            <p class="pa-meta">
              {{ state.placeNames[draft.place_id] ?? "未关联场所" }} ·
              {{ formatTimestamp(draft.created_at) }}
            </p>
            <div class="pa-row-actions">
              <button type="button" class="pa-link" @click="exportContribution(draft.id)">
                导出
              </button>
              <button type="button" class="pa-link" @click="deleteDraft(draft.id)">删除</button>
            </div>
          </div>
        </li>
      </ul>
    </section>
  </section>
</template>

<style scoped src="./StaticRecordsView.css"></style>
