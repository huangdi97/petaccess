<script setup lang="ts">
/**
 * Contribution, in four steps: what did you see, where and when, a review of what
 * will be saved, then the package. Nothing is sent anywhere - step four produces a
 * file or a local record, and says which.
 */
import { computed, ref } from "vue";
import { addDraft, addObservation, exportContribution, notify, state } from "../store";
import { readTermsAcceptance } from "../terms";

const kinds = [
  {
    value: "observed_animal_present",
    label: "看到了动物",
    draftKind: "animal_observation" as const,
  },
  { value: "observed_rule_change", label: "规则有变化", draftKind: "new_rule" as const },
  {
    value: "observed_staff_response",
    label: "工作人员处理",
    draftKind: "evidence" as const,
  },
];

const step = ref(1);
const kind = ref(kinds[0]);
const placeId = ref(state.bundle?.place.place_id ?? "");
const observedAt = ref(new Date().toISOString().slice(0, 10));
const note = ref("");
const sourceUrl = ref("");
const accepted = ref(readTermsAcceptance() !== null);
const busy = ref(false);
const saved = ref<{ kind: "observation" | "draft"; draftId?: string } | null>(null);

const canNext = computed(() => {
  if (step.value === 2) return note.value.trim().length >= 10 && Boolean(placeId.value);
  return true;
});

async function next(): Promise<void> {
  if (step.value < 4) {
    step.value += 1;
    return;
  }
  if (!accepted.value) {
    notify("请先阅读并同意用户协议");
    return;
  }
  busy.value = true;
  try {
    if (kind.value.draftKind === "animal_observation") {
      await addObservation({
        placeId: placeId.value || undefined,
        factType: kind.value.value,
        observedAt: observedAt.value,
        note: note.value,
      });
      saved.value = { kind: "observation" };
    } else {
      const draft = await addDraft({
        kind: kind.value.draftKind,
        fields: { note: note.value, fact_type: kind.value.value },
        sourceUrl: sourceUrl.value || null,
        observedAt: observedAt.value,
        placeId: placeId.value || undefined,
      });
      saved.value = { kind: "draft", draftId: draft.id };
    }
    notify("已保存到本设备");
    step.value = 1;
    note.value = "";
    sourceUrl.value = "";
  } catch (error) {
    notify(error instanceof Error ? error.message : String(error));
  } finally {
    busy.value = false;
  }
}

function back(): void {
  if (step.value > 1) step.value -= 1;
}
</script>

<template>
  <section class="pa-wizard">
    <ol class="pa-steps">
      <li
        v-for="index in 4"
        :key="index"
        :class="{ 'is-on': step === index, 'is-done': step > index }"
      >
        {{ index }}
      </li>
    </ol>

    <div v-if="step === 1">
      <p class="pa-wizard-q">你刚刚知道什么？</p>
      <label v-for="item in kinds" :key="item.value" class="pa-wizard-option">
        <input v-model="kind" type="radio" :value="item" />
        {{ item.label }}
      </label>
    </div>

    <div v-else-if="step === 2">
      <p class="pa-wizard-q">在哪里、什么时候？</p>
      <label class="pa-field"><span>场所</span><input v-model="placeId" type="text" /></label>
      <label class="pa-field"><span>日期</span><input v-model="observedAt" type="date" /></label>
      <label class="pa-field">
        <span>你看到了什么</span>
        <textarea v-model="note" rows="4" placeholder="至少 10 个字，写事实不写结论"></textarea>
      </label>
      <label v-if="kind.draftKind !== 'animal_observation'" class="pa-field">
        <span>来源链接（可选）</span><input v-model="sourceUrl" type="url" />
      </label>
    </div>

    <div v-else-if="step === 3">
      <p class="pa-wizard-q">确认一下</p>
      <dl class="pa-pairs">
        <div>
          <dt>类型</dt>
          <dd>{{ kind.label }}</dd>
        </div>
        <div>
          <dt>场所</dt>
          <dd>{{ state.placeNames[placeId] ?? placeId ?? "未选择" }}</dd>
        </div>
        <div>
          <dt>日期</dt>
          <dd>{{ observedAt }}</dd>
        </div>
        <div>
          <dt>说明</dt>
          <dd>{{ note }}</dd>
        </div>
      </dl>
      <label class="pa-check">
        <input v-model="accepted" type="checkbox" /> 我已阅读并同意《用户协议》
      </label>
    </div>

    <div v-else>
      <p class="pa-wizard-q">保存到哪里？</p>
      <p class="pa-fine">
        这份记录只进本设备，不会上传，也不会自动变成公开事实。需要送达时导出提交包。
      </p>
      <button
        v-if="saved?.kind === 'draft' && saved.draftId"
        type="button"
        class="pa-secondary"
        @click="exportContribution(saved.draftId)"
      >
        导出提交包
      </button>
    </div>

    <div class="pa-wizard-actions">
      <button type="button" class="pa-secondary" :disabled="step === 1" @click="back">
        上一步
      </button>
      <button type="button" class="pa-primary" :disabled="!canNext || busy" @click="next">
        {{ step === 4 ? (busy ? "保存中…" : "保存") : "下一步" }}
      </button>
    </div>
  </section>
</template>
