<script setup lang="ts">
/**
 * The individual judgement, shaped as the page's lead: one sentence a visitor can
 * stop at, one line of scope, and the reasoning behind a single disclosure. NHS
 * typography guidance allows exactly one lead paragraph per page; this is it.
 */
import { computed } from "vue";
import type { IconName } from "@petaccess/design-tokens";
import PaIcon from "../../components/ui/PaIcon.vue";
import { state } from "../store";
import { conditionLabel } from "../labels";

/** Status is icon + text + colour — never colour alone (design spec §3). */
const statusIcon = computed<IconName>(() => {
  switch (state.answer?.normative_result.effect) {
    case "allowed":
      return "check-circle";
    case "prohibited":
      return "x-circle";
    case "conditional":
      return "warning";
    default:
      return "question-circle";
  }
});
</script>

<template>
  <section class="pa-answer" :data-effect="state.answer?.normative_result.effect ?? 'neutral'">
    <!-- The lead always exists: with no animal context it says so, rather than
         silently rendering nothing where the answer would be. -->
    <p class="pa-lead" :data-effect="state.answer?.normative_result.effect ?? 'neutral'">
      <PaIcon :name="statusIcon" size="md" />
      <span v-if="state.answer">{{ state.answer.normative_result.summary }}</span>
      <span v-else>未指定动物语境，因此不给出个体结论。</span>
    </p>
    <p class="pa-scope">
      <template v-if="state.answer">
        判定状态 {{ state.answer.normative_result.status }} · 生效范围
        {{ state.answer.scope_summary.scope_level }}
      </template>
      <template v-else>
        以下是该场所已发布的规则本身 —— 规则不等于现场事实，没有规则也不等于允许。
      </template>
    </p>
    <template v-if="state.answer">
      <p v-if="state.answer.condition_evaluation.missing_inputs.length" class="pa-warn">
        缺少输入：{{ state.answer.condition_evaluation.missing_inputs.join("、") }} ——
        未知不等于允许。
      </p>

      <details class="pa-more">
        <summary>判断依据</summary>
        <ul v-if="state.answer.condition_evaluation.unmet.length" class="pa-list-plain">
          <li
            v-for="item in state.answer.condition_evaluation.unmet"
            :key="`${item.rule_id}-${item.condition_type}`"
          >
            未满足：{{ conditionLabel(item.condition_type) }}（规则 {{ item.rule_id.slice(0, 8) }}）
          </li>
        </ul>
        <div class="pa-why">
          <h3>为什么</h3>
          <ol>
            <li v-for="step in state.answer.explanation_items" :key="step.key">
              <strong>{{ step.title }}</strong
              >：{{ step.detail }}
            </li>
          </ol>
        </div>
        <ul v-if="state.answer.next_actions.length" class="pa-list-plain">
          <li v-for="action in state.answer.next_actions" :key="action">{{ action }}</li>
        </ul>
        <p
          v-for="entry in state.answer.evidence_state.rules"
          :key="entry.rule_id"
          class="pa-provenance"
        >
          {{ entry.provenance_statement }}
        </p>
      </details>
    </template>
  </section>
</template>

<style scoped src="./PlaceAnswerSection.css"></style>
