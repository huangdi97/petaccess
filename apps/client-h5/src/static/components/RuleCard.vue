<script setup lang="ts">
/**
 * One rule in three layers of attention: the verdict a visitor came for, the scope
 * they need to judge it, and the paperwork behind a disclosure. Built after the
 * GOV.UK/ NHS convention that small copy is used sparingly and detail that only some
 * readers need is hidden behind one reveal, not stacked in five lines of dots.
 */
import { computed } from "vue";
import type { PlaceBundle } from "../runtime";
import PlaceMediaList from "./PlaceMediaList.vue";
import { actionLabel, conditionLabel, effectLabel, formatTimestamp, scopeLabel } from "../labels";

const props = defineProps<{
  rule: PlaceBundle["rules"][number];
  zoneName: string;
  source: PlaceBundle["sources"][number] | null;
  sources: PlaceBundle["sources"];
  media: PlaceBundle["media"];
  contradictions: PlaceBundle["reality"];
}>();

const conditions = computed(() =>
  (props.rule.conditions ?? []).map((condition) => conditionLabel(condition.condition_type)),
);
</script>

<template>
  <article class="pa-rule" :data-effect="rule.effect">
    <p class="pa-verdict">
      <span class="pa-verdict-scope"
        >{{ scopeLabel(rule.animal_scope) }} · {{ actionLabel(rule.action) }}</span
      >
      <span class="pa-verdict-effect">{{ effectLabel(rule.effect) }}</span>
    </p>
    <p class="pa-scope">
      {{ zoneName }}<template v-if="conditions.length"> · {{ conditions.join(" · ") }}</template>
      <template v-if="rule.last_verified_at">
        · 核验于 {{ formatTimestamp(rule.last_verified_at) }}</template
      >
    </p>

    <p v-if="contradictions.length" class="pa-contradiction">
      现场记录与之不符：{{ contradictions[0]?.summary }}
    </p>

    <PlaceMediaList v-if="media.length" :items="media" :sources="sources" />

    <details class="pa-more">
      <summary>来源与核验细节</summary>
      <dl class="pa-pairs">
        <div>
          <dt>规则层级</dt>
          <dd>{{ rule.rule_layer ?? "未记录" }}</dd>
        </div>
        <div>
          <dt>强制程度</dt>
          <dd>{{ rule.mandatory_level ?? "未记录" }}</dd>
        </div>
        <div>
          <dt>生效区间</dt>
          <dd>
            {{ formatTimestamp(rule.effective_from) }} → {{ formatTimestamp(rule.effective_to) }}
          </dd>
        </div>
        <div>
          <dt>来源</dt>
          <dd>
            <a v-if="source?.url" :href="source.url" target="_blank" rel="noopener noreferrer">{{
              source.title
            }}</a>
            <template v-else-if="source">{{ source.title }}（无公开链接）</template>
            <template v-else>来源未收录</template>
          </dd>
        </div>
      </dl>
    </details>
  </article>
</template>

<style scoped src="./RuleCard.css"></style>
