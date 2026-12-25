<script setup lang="ts">
import { computed } from "vue";
import { evaluate, nowIso, RULE_ACTIONS, type RuleAction } from "@petaccess/domain-core";
import PaIcon from "../../components/ui/PaIcon.vue";
import type { PlaceBundle } from "../runtime";
import { actionLabel } from "../labels";
import {
  activePet,
  queryAnimal,
  setAction,
  setAnimalChoice,
  setQueryCount,
  setQueryRole,
  setZone,
  state,
  type AnimalChoice,
  type QueryRole,
} from "../store";
import { animalTitle, usePlaceDecision } from "./placeDecision";
import { oldestVerification } from "../freshness";

const props = defineProps<{ bundle: PlaceBundle; expanded: boolean }>();
defineEmits<{ section: [section: string] }>();
const { selected, zones } = usePlaceDecision(() => props.bundle);
/** Age of this place's collected rules, stated as a whole so it cannot be read as one rule's date. */
const collectedAge = computed(() => oldestVerification(props.bundle.rules));
// Prototype 空间 tab: each action is judged on its own. Allowed entry never
// implies allowed dining or stay, so the four actions are evaluated separately.
const MATRIX = [
  { action: "enter", name: "进入" },
  { action: "dine", name: "随行用餐" },
  { action: "stay", name: "停留" },
  { action: "pass_through", name: "通过" },
] as const;
const VERDICT_LABELS: Record<string, string> = {
  MATCH: "允许",
  CONDITIONAL: "有条件",
  RESTRICTED: "限制",
  UNKNOWN: "待确认",
  CONFLICT: "冲突",
};
const matrix = computed(() => {
  const animal = queryAnimal.value;
  const placeId = props.bundle.place.place_id;
  return (props.bundle.zones ?? []).map((zone) => ({
    zone,
    cells: MATRIX.map((item) => {
      const status = animal
        ? evaluate(
            {
              animal,
              place_id: placeId,
              date_time: nowIso(),
              intended_action: item.action,
              zone_id: zone.zone_id,
              declared_role: null,
            },
            props.bundle.rules,
          ).status
        : "UNKNOWN";
      return { ...item, status, verdict: VERDICT_LABELS[status] ?? "待确认" };
    }),
  }));
});
const zone = computed(() => zones.value.find((item) => item.zoneId === state.zoneId));
const previewZones = computed(() =>
  zone.value || (state.answer && selected.value.count)
    ? []
    : zones.value.filter((item) => item.count).slice(0, 2),
);
const notice = computed(() => {
  if (selected.value.tone === "conflict") return "当前适用的规则相互矛盾，建议直接向管理方确认。";
  if (selected.value.missing.length) return "还需确认" + selected.value.missing.join("、");
  if (selected.value.count > 0) return "";
  if (previewZones.value.length) return "";
  return "当前范围没有对应规则，无法判断是否允许。";
});
/** The individual facts the evaluator actually used — never a guessed profile. */
const contextSummary = computed(() => {
  const animal = queryAnimal.value;
  if (!animal) return "公开规定 · 未指定个体";
  const bits = [animalTitle.value];
  if (animal.weight_kg != null) bits.push(`${animal.weight_kg} kg`);
  if (animal.shoulder_height_cm != null) bits.push(`肩高 ${animal.shoulder_height_cm} cm`);
  if (animal.count != null) bits.push(`${animal.count} 只`);
  if (animal.service_role === "working") bits.push("服役犬");
  return `按 ${bits.join(" · ")} 求值`;
});
</script>

<template>
  <section id="q-verdict" class="pa-question">
    <div class="pa-answer" :data-effect="selected.tone" aria-live="polite">
      <p class="question">
        <PaIcon :name="selected.icon" :size="20" />{{ animalTitle }} ·
        {{ actionLabel(state.action) }} ·
        {{ zone?.name ?? (previewZones.length ? "分区规定" : "场所通则") }}
      </p>
      <h2 class="pa-lead" :data-effect="selected.tone">
        {{ previewZones.length ? "请按区域查看" : selected.title }}
      </h2>
      <p v-for="area in previewZones" :key="area.zoneId!">
        <strong>{{ area.name }}</strong> · {{ area.title }}
        <template v-if="area.conditions"> · {{ area.conditions }}</template>
        <template v-if="area.disputed"> · 有争议</template>
      </p>
      <p v-if="previewZones.length && selected.count">场所通则 · {{ selected.title }}</p>
      <p v-if="selected.conditions">{{ selected.conditions }}</p>
      <p v-if="selected.unmet.length">当前未满足{{ selected.unmet.join("、") }}</p>
      <p v-if="selected.disputed">适用规则存在争议，建议向管理方确认。</p>
      <p v-if="notice">{{ notice }}</p>
      <p class="pa-scope">{{ contextSummary }}</p>
      <p class="pa-scope">本场所收录规则时效 · {{ collectedAge.text }}</p>
      <p v-if="selected.source && !previewZones.length" class="pa-scope">
        {{ selected.source }} · {{ selected.date ? selected.date + " 核验" : "核验日期未记录" }}
        <template v-if="selected.date"> · {{ selected.verification.text }}</template>
        <template v-if="selected.count > 1"> · 共 {{ selected.count }} 条规则</template>
      </p>
      <p v-if="state.queryRole === 'personal_coexistence_preference'" class="pa-scope">
        明示限制无法保证现场没有动物。服务犬另查。
      </p>
      <div class="lead-links">
        <button type="button" @click="$emit('section', 'rules')">查看规则</button>
        <button type="button" @click="$emit('section', 'evidence')">查看依据</button>
      </div>
    </div>
    <div id="q-context" class="pa-controls" role="group" aria-label="你的情况">
      <label
        >查询方式
        <select
          :value="state.queryRole"
          @change="setQueryRole(($event.target as HTMLSelectElement).value as QueryRole)"
        >
          <option value="browse_public_facts">公开规定</option>
          <option value="personal_coexistence_preference">避开普通犬</option>
          <option value="with_animal">携宠或服务犬</option>
        </select>
      </label>
      <label v-if="state.queryRole === 'with_animal'"
        >动物
        <select
          :value="state.animalChoice"
          @change="setAnimalChoice(($event.target as HTMLSelectElement).value as AnimalChoice)"
        >
          <option v-if="activePet" value="profile">{{ activePet.name }} · 档案</option>
          <option v-else-if="state.animalChoice === 'profile'" value="profile">
            普通犬（默认）
          </option>
          <option value="dog">普通犬</option>
          <option value="cat">猫</option>
          <option value="service_dog">服务犬</option>
        </select>
      </label>
      <label
        >行为
        <select
          :value="state.action"
          @change="setAction(($event.target as HTMLSelectElement).value as RuleAction)"
        >
          <option v-for="action in RULE_ACTIONS" :key="action" :value="action">
            {{ actionLabel(action) }}
          </option>
        </select>
      </label>
      <label v-if="queryAnimal"
        >数量
        <select
          :value="state.queryCount"
          @change="setQueryCount(Number(($event.target as HTMLSelectElement).value))"
        >
          <option :value="1">1 只</option>
          <option :value="2">2 只</option>
          <option :value="3">3 只及以上</option>
        </select>
      </label>
      <label
        >区域
        <select
          :value="state.zoneId ?? ''"
          @change="setZone(($event.target as HTMLSelectElement).value || null)"
        >
          <option value="">场所通则</option>
          <option v-for="item in zones" :key="item.zoneId!" :value="item.zoneId">
            {{ item.name }}
          </option>
        </select>
      </label>
    </div>

    <section v-if="zones.length || expanded" class="pa-block">
      <h2>分区规则</h2>
      <p v-if="!zones.length" class="pa-scope">暂无已收录分区。</p>
      <button
        v-for="item in expanded ? zones : zones.slice(0, 3)"
        :key="item.zoneId!"
        type="button"
        class="zone-row"
        :aria-pressed="item.zoneId === state.zoneId"
        @click="setZone(item.zoneId === state.zoneId ? null : item.zoneId)"
      >
        <strong>{{ item.name }}</strong>
        <span class="zone-summary">
          <span class="zone-effect" :data-effect="item.tone">
            <PaIcon :name="item.icon" size="sm" />{{ item.title }}
          </span>
          <span v-if="item.conditions">{{ item.conditions }}</span>
          <span v-if="item.unmet.length">当前未满足{{ item.unmet.join("、") }}</span>
          <span v-if="item.disputed">规则存在争议</span>
          <span v-if="item.missing.length">还需确认{{ item.missing.join("、") }}</span>
          <span v-if="expanded && item.source">
            {{ item.source }} · {{ item.date ? item.date + " 核验" : "核验日期未记录" }}
          </span>
        </span>
        <PaIcon :name="item.zoneId === state.zoneId ? 'check' : 'arrow-right'" size="sm" />
      </button>
      <button
        v-if="!expanded && zones.length > 3"
        type="button"
        class="pa-link"
        @click="$emit('section', 'spaces')"
      >
        全部 {{ zones.length }} 个区域
      </button>
    </section>
    <section v-if="expanded && matrix.length" class="pa-block">
      <h2>各区域准入情况</h2>
      <p class="pa-scope">每种行为单独判断。允许进入不代表可以停留或随行用餐。</p>
      <div v-for="row in matrix" :key="row.zone.zone_id" class="zone-matrix">
        <strong>{{ row.zone.display_name }}</strong>
        <ul>
          <li v-for="cell in row.cells" :key="cell.action" :data-tone="cell.status">
            <span>{{ cell.name }}</span>
            <b>{{ cell.verdict }}</b>
          </li>
        </ul>
        <button
          type="button"
          class="pa-link"
          @click="
            setZone(row.zone.zone_id);
            $emit('section', 'rules');
          "
        >
          查看本区规定
        </button>
      </div>
    </section>
  </section>
</template>

<style scoped src="./PlaceAnswerSection.css"></style>
