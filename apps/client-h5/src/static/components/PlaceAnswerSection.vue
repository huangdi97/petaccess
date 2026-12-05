<script setup lang="ts">
/**
 * The individual judgement block: effect, unmet conditions, why-steps, next
 * actions and provenance. Extracted from the page to keep both inside the
 * engineering gate's vue budget; it holds no logic of its own.
 */
import { state } from "../store";
import { conditionLabel } from "../labels";
</script>

<template>
  <section class="pa-block pa-answer">
    <h2>判断</h2>
    <template v-if="state.answer">
      <p class="pa-effect" :data-effect="state.answer.normative_result.effect">
        {{ state.answer.normative_result.summary }}
      </p>
      <p class="pa-fine">
        判定状态：{{ state.answer.normative_result.status }} · 生效范围：{{
          state.answer.scope_summary.scope_level
        }}
      </p>
      <p v-if="state.answer.condition_evaluation.missing_inputs.length" class="pa-warn">
        缺少输入：{{ state.answer.condition_evaluation.missing_inputs.join("、") }} ——
        未知不等于允许。
      </p>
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
    </template>
    <p v-else class="pa-note">
      未指定动物语境，因此不给出个体结论。以下是该场所已发布的规则本身 —— 规则不等于现场事实。
    </p>
  </section>
</template>

<style scoped src="./PlaceAnswerSection.css"></style>
