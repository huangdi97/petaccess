<script setup lang="ts">
/** 记录：公开已核验事实 / 本设备私人观察 / 贡献草稿，三者严格分区。 */
import { computed, onMounted, ref } from "vue";
import {
  addDraft,
  addObservation,
  deleteDraft,
  deleteObservation,
  exportContribution,
  notify,
  state,
} from "../store";
import { formatTimestamp, sourceTypeLabel } from "../labels";

const factType = ref("observed_animal_present");
const observedAt = ref(new Date().toISOString().slice(0, 16));
const note = ref("");
const placeId = ref("");
const draftKind = ref("animal_observation");
const draftNote = ref("");
const sourceUrl = ref("");

const bundle = computed(() => state.bundle);
const publicReality = computed(() => bundle.value?.reality ?? []);

onMounted(() => {
  if (bundle.value) placeId.value = bundle.value.place.place_id;
});

async function saveObservation(): Promise<void> {
  try {
    await addObservation({
      placeId: placeId.value || undefined,
      factType: factType.value,
      observedAt: observedAt.value,
      note: note.value || null,
    });
    note.value = "";
  } catch (error) {
    notify(error instanceof Error ? error.message : String(error));
  }
}

async function saveDraft(): Promise<void> {
  try {
    await addDraft({
      kind: draftKind.value as never,
      fields: { note: draftNote.value, fact_type: factType.value },
      sourceUrl: sourceUrl.value || null,
      observedAt: observedAt.value,
      placeId: placeId.value || undefined,
    });
    draftNote.value = "";
    sourceUrl.value = "";
  } catch (error) {
    notify(error instanceof Error ? error.message : String(error));
  }
}
</script>

<template>
  <section class="pa-page">
    <header class="pa-page-head">
      <h1>记录</h1>
      <p class="pa-lede">
        公开已核验事实、你自己的本地观察、以及尚未提交的贡献草稿，是三种不同的东西。
      </p>
    </header>

    <section class="pa-block">
      <h2>已发布的现场记录</h2>
      <p v-if="!publicReality.length" class="pa-empty">
        尚未选择场所，或该场所暂无已核验的公开记录。没有记录不等于没有动物出现。
      </p>
      <article v-for="record in publicReality" :key="record.reality_id" class="pa-item">
        <p class="pa-item-head">
          <span class="pa-badge pa-badge-public">已核验 · 公开</span>
          {{ record.summary || record.fact_type }}
        </p>
        <p class="pa-meta">
          观察于 {{ formatTimestamp(record.observed_at) }} · 核验
          {{ formatTimestamp(record.verified_at) }}
        </p>
      </article>
      <p v-if="bundle" class="pa-fine">
        来源类型：{{ sourceTypeLabel(bundle.sources[0]?.source_type) }}（详见场所页来源列表）
      </p>
    </section>

    <section class="pa-block">
      <h2>本设备私人观察</h2>
      <p class="pa-fine">只保存在这台设备上，不会上传，也不会自动变成公开记录。</p>
      <div class="pa-form">
        <label class="pa-field"
          ><span>场所 ID</span
          ><input v-model="placeId" type="text" placeholder="先打开一个场所会自动填入"
        /></label>
        <label class="pa-field"
          ><span>事实类型</span>
          <select v-model="factType">
            <option value="observed_animal_present">看到动物出现</option>
            <option value="observed_rule_change">规则发生变化</option>
            <option value="observed_staff_response">工作人员响应</option>
            <option value="observed_facility">设施情况</option>
          </select>
        </label>
        <label class="pa-field"
          ><span>观察时间</span><input v-model="observedAt" type="datetime-local"
        /></label>
        <label class="pa-field"
          ><span>备注</span><input v-model="note" type="text" placeholder="只写你实际看到的事实"
        /></label>
        <button type="button" class="pa-primary" @click="saveObservation">保存本地观察</button>
      </div>

      <ul class="pa-list">
        <li v-for="item in state.observations" :key="item.id">
          <div class="pa-item">
            <p class="pa-item-head">
              <span class="pa-badge">仅本设备</span>
              {{ item.fact_type }} · {{ formatTimestamp(item.observed_at) }}
            </p>
            <p v-if="item.note" class="pa-meta">{{ item.note }}</p>
            <p class="pa-meta">{{ item.place_id.slice(0, 8) }}</p>
            <button type="button" class="pa-link" @click="deleteObservation(item.id)">删除</button>
          </div>
        </li>
      </ul>
    </section>

    <section class="pa-block">
      <h2>贡献草稿</h2>
      <p class="pa-fine">
        草稿保存在本设备。导出只是把文件交给你，**不代表已经送达维护者，更不代表已发布**。
      </p>
      <div class="pa-form">
        <label class="pa-field"
          ><span>类别</span>
          <select v-model="draftKind">
            <option value="new_place">发现新场所</option>
            <option value="place_correction">场所资料纠错</option>
            <option value="new_rule">新规则</option>
            <option value="rule_change">规则变化</option>
            <option value="animal_observation">动物现场观察</option>
            <option value="staff_response">工作人员响应</option>
            <option value="facility">设施信息</option>
            <option value="evidence">证据来源补充</option>
          </select>
        </label>
        <label class="pa-field"
          ><span>事实摘要</span><input v-model="draftNote" type="text"
        /></label>
        <label class="pa-field"
          ><span>来源链接（可选）</span><input v-model="sourceUrl" type="url"
        /></label>
        <button type="button" class="pa-primary" @click="saveDraft">保存草稿</button>
      </div>

      <ul class="pa-list">
        <li v-for="draft in state.drafts" :key="draft.id">
          <div class="pa-item">
            <p class="pa-item-head">
              <span class="pa-badge">{{ draft.state }}</span>
              {{ draft.kind }}
            </p>
            <p class="pa-meta">
              {{ draft.place_id.slice(0, 8) }} · {{ formatTimestamp(draft.created_at) }}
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

<style scoped>
.pa-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.pa-page-head h1 {
  font-size: 24px;
  margin-bottom: 6px;
}
.pa-lede,
.pa-fine,
.pa-empty,
.pa-meta {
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
.pa-item {
  padding: 10px 0;
  border-bottom: 1px solid var(--pa-color-border-subtle);
}
.pa-item-head {
  font-size: 14px;
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 3px;
}
.pa-badge {
  font-size: 11px;
  padding: 2px 6px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 2px;
  color: var(--pa-color-text-muted);
}
.pa-badge-public {
  color: var(--pa-color-accent);
  border-color: var(--pa-color-status-allowed-bg);
}
.pa-form {
  display: grid;
  gap: 8px;
  margin: 10px 0 14px;
}
.pa-field {
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 11px;
  color: var(--pa-color-text-muted);
}
.pa-field input,
.pa-field select {
  padding: 8px;
  font-size: 13px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 3px;
  background: var(--pa-color-bg-surface);
}
.pa-primary {
  padding: 10px;
  font-size: 14px;
  background: var(--pa-color-accent);
  color: var(--pa-color-bg-surface);
  border: 0;
  border-radius: 3px;
}
.pa-link,
.pa-row-actions button {
  background: none;
  border: 0;
  padding: 4px 0;
  font-size: 12px;
  color: var(--pa-color-accent);
  text-decoration: underline;
}
.pa-row-actions {
  display: flex;
  gap: 14px;
}
.pa-list {
  list-style: none;
  margin: 0;
  padding: 0;
}
</style>
