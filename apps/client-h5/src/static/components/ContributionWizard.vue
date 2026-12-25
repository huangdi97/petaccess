<script setup lang="ts">
import { computed, ref } from "vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import { addDraft, addObservation, exportContribution, notify, state } from "../store";
import { kinds, todayLocal, validSource } from "./ContributionOptions";
import ConsentGate from "./ConsentGate.vue";

const props = defineProps<{ accepted: boolean }>();
const emit = defineEmits<{ accept: [] }>();
const placeId = defineModel<string>("placeId", { required: true });
const reviewing = defineModel<boolean>("reviewing", { default: false });
const steps = ["选类型", "场所与日期", "填写现场", "核对保存"];
const step = ref(1);
const choice = ref(0);
const selected = computed(() => kinds[choice.value]);
const observation = computed(() => selected.value.kind === "animal_observation");
const placeNames = computed(() => {
  const current = state.bundle?.place;
  return current
    ? { ...state.placeNames, [current.place_id]: current.display_name }
    : state.placeNames;
});
const observedAt = ref(todayLocal());
const note = ref("");
const sourceUrl = ref("");
const busy = ref(false);
const saved = ref(false);
const draftId = ref("");
const heading = ref<HTMLElement>();
const sourceValid = computed(() => observation.value || validSource(sourceUrl.value));
const placeReady = computed(
  () =>
    Boolean(placeNames.value[placeId.value]) &&
    observedAt.value.length === 10 &&
    observedAt.value <= todayLocal(),
);
const detailsValid = computed(() => note.value.trim().length >= 10 && sourceValid.value);
const summary = computed(() => ({
  类型: selected.value.title,
  场所: placeNames.value[placeId.value],
  日期: observedAt.value,
  描述: note.value.trim(),
  ...(observation.value || !sourceUrl.value.trim() ? {} : { 来源: sourceUrl.value.trim() }),
}));
const title = computed(() => {
  if (saved.value) return observation.value ? "已保存为私人观察" : "草稿已保存在本机";
  return ["你刚刚发现了什么？", "在哪里、什么时候？", selected.value.title, "核对你的记录"][
    step.value - 1
  ];
});
const canNext = computed(
  () =>
    step.value === 1 ||
    (step.value === 2 && placeReady.value) ||
    (step.value === 3 && detailsValid.value) ||
    (step.value === 4 && props.accepted),
);

function go(target: number) {
  step.value = target;
  reviewing.value = target === 4;
  heading.value?.focus();
}

function restart() {
  note.value = "";
  sourceUrl.value = "";
  observedAt.value = todayLocal();
  saved.value = false;
  draftId.value = "";
  go(1);
}

async function next() {
  if (busy.value || saved.value || !canNext.value) return;
  if (step.value < 4) return go(step.value + 1);
  busy.value = true;
  try {
    const common = { placeId: placeId.value, observedAt: observedAt.value };
    const { kind, fact } = selected.value;
    if (kind === "animal_observation") {
      await addObservation({ ...common, factType: fact, note: note.value.trim() });
    } else {
      const draft = await addDraft({
        ...common,
        kind,
        fields: { note: note.value.trim(), fact_type: fact },
        sourceUrl: sourceUrl.value.trim() || null,
      });
      draftId.value = draft.id;
    }
    saved.value = true;
    reviewing.value = false;
    heading.value?.focus();
  } catch (error) {
    notify(error instanceof Error ? error.message : "保存失败，请重试");
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <section class="pa-wizard" aria-labelledby="contribution-title">
    <p class="pa-step-progress" aria-label="当前步骤">{{ step }} / 4</p>
    <ol class="pa-contribution-steps" aria-label="贡献步骤">
      <li
        v-for="(title, i) in steps"
        :key="title"
        :aria-current="!saved && step === i + 1 ? 'step' : undefined"
        :class="{ active: step >= i + 1 }"
      >
        <span
          ><PaIcon v-if="saved || step > i + 1" name="check" size="sm" /><template v-else>{{
            i + 1
          }}</template></span
        >{{ title }}
      </li>
    </ol>
    <h2 id="contribution-title" ref="heading" tabindex="-1" aria-live="polite">
      {{ title }}
    </h2>
    <div v-if="saved" class="pa-done">
      <p>{{ placeNames[placeId] }} · {{ selected.title }}</p>
      <p>内容尚未送达。请将导出的文件交给维护者，经核验后才可能公开。</p>
      <button
        v-if="draftId && state.drafts.some((item) => item.id === draftId)"
        type="button"
        class="primary"
        @click="exportContribution(draftId)"
      >
        导出本次草稿
      </button>
      <p v-else-if="observation">可在「私人观察」中生成提交包，按需附带图片证据。</p>
      <button type="button" @click="restart">再记一条</button>
    </div>
    <form v-else @submit.prevent="next">
      <fieldset v-if="step === 1" class="pa-options" aria-labelledby="contribution-title">
        <label v-for="(item, i) in kinds" :key="item.kind" :class="{ selected: choice === i }">
          <span class="option-icon"><PaIcon :name="item.icon" :size="20" /></span>
          <span
            >{{ item.prototypeTitle }}<small>{{ item.hint }}</small></span
          >
          <input v-model="choice" type="radio" name="contribution-kind" :value="i" />
        </label>
      </fieldset>
      <div v-else-if="step === 2" class="pa-fields">
        <label
          >场所
          <select v-model="placeId" required>
            <option disabled value="">请选择场所</option>
            <option v-for="(name, id) in placeNames" :key="id" :value="id">{{ name }}</option>
          </select>
        </label>
        <p v-if="!Object.keys(placeNames).length">暂无可选场所，请先回首页选择有数据的城市。</p>
        <label
          >观察日期<input v-model="observedAt" required type="date" :max="todayLocal()"
        /></label>
      </div>
      <div v-else-if="step === 3" class="pa-fields">
        <label
          >现场描述
          <textarea
            v-model="note"
            required
            rows="4"
            maxlength="800"
            :placeholder="selected.example"
          ></textarea>
          <small>至少 10 个字，不填写姓名、电话或住户信息。已写 {{ note.trim().length }} 字</small>
        </label>
        <label v-if="!observation"
          >公开来源链接（可选）
          <input
            v-model="sourceUrl"
            type="url"
            placeholder="https://"
            :aria-invalid="!sourceValid"
          />
          <small v-if="!sourceValid" role="alert">请填写不含账号密码的公开网页地址。</small>
        </label>
      </div>
      <div v-else>
        <dl>
          <div v-for="(value, label) in summary" :key="label">
            <dt>{{ label }}</dt>
            <dd>{{ value }}</dd>
          </div>
        </dl>
        <p v-if="accepted">
          已同意<a href="#/terms" target="_blank" rel="noopener">《用户协议》</a
          >，本次只保存到设备。
        </p>
        <ConsentGate v-else :accepted="accepted" @accept="emit('accept')" />
      </div>
      <div class="pa-wizard-actions">
        <button v-if="step > 1" type="button" :disabled="busy" @click="go(step - 1)">上一步</button>
        <button type="submit" class="primary" :disabled="!canNext || busy">
          {{ step === 4 ? (busy ? "保存中…" : "保存到本机") : "下一步" }}
        </button>
      </div>
    </form>
  </section>
</template>

<style scoped src="./ContributionWizard.css"></style>
