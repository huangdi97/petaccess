<script setup lang="ts">
/**
 * One rule in three layers of attention: the verdict a visitor came for, the scope
 * they need to judge it, and the paperwork behind a disclosure. Built after the
 * GOV.UK/ NHS convention that small copy is used sparingly and detail that only some
 * readers need is hidden behind one reveal, not stacked in five lines of dots.
 */
import { computed, ref } from "vue";
import { DISPUTE_REASONS, buildDisputePackage } from "../dispute";
import type { PlaceBundle } from "../runtime";
import PlaceMediaList from "./PlaceMediaList.vue";
import {
  actionLabel,
  conditionLabel,
  effectLabel,
  formatTimestamp,
  mandatoryLevelLabel,
  ruleLayerLabel,
  scopeLabel,
} from "../labels";

const props = defineProps<{
  rule: PlaceBundle["rules"][number];
  zoneName: string;
  source: PlaceBundle["sources"][number] | null;
  sources: PlaceBundle["sources"];
  media: PlaceBundle["media"];
  contradictions: PlaceBundle["reality"];
  disputes: PlaceBundle["disputes"];
  replacement: PlaceBundle["rules"][number] | null;
}>();

const reasons = DISPUTE_REASONS;

function reasonLabel(code: string | undefined): string {
  return reasons.find((item) => item.code === code)?.label ?? "理由未记录";
}
const reason = ref(reasons[0].code as string);
const statement = ref("");
const filedBy = ref("");
const filed = ref<string | null>(null);

/** Filing is a download, not a write: nothing here reaches a server. */
function fileDispute(): void {
  try {
    const document = buildDisputePackage({
      placeId: props.rule.place_id,
      subjectType: "rule",
      subjectId: props.rule.id,
      reasonCode: reason.value,
      statement: statement.value,
      filedBy: filedBy.value,
    });
    const blob = new Blob([document], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");
    link.href = url;
    link.download = `petaccess-dispute-${props.rule.id.slice(0, 8)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    filed.value = "已生成异议包，请交给维护者";
  } catch (error) {
    filed.value = error instanceof Error ? error.message : String(error);
  }
}

const conditions = computed(() =>
  (props.rule.conditions ?? []).map((condition) => conditionLabel(condition.condition_type)),
);
</script>

<template>
  <details class="pa-rule" :data-effect="rule.effect">
    <summary class="pa-verdict">
      <span class="pa-verdict-scope"
        >{{ scopeLabel(rule.animal_scope) }} · {{ actionLabel(rule.action) }}</span
      >
      <span class="pa-verdict-effect">{{ effectLabel(rule.effect) }}</span>
      <span v-if="rule.status !== 'current'" class="pa-superseded">
        该规则状态：{{ rule.status === "superseded" ? "已被新规则取代" : rule.status }}
        <template v-if="replacement">
          · 现行规则：{{ effectLabel(replacement.effect) }}
          <span class="pa-superseded-diff">（原为 {{ effectLabel(rule.effect) }}）</span>
          <template v-if="(replacement.conditions ?? []).length">
            （{{
              (replacement.conditions ?? [])
                .map((c) => conditionLabel(c.condition_type))
                .join(" · ")
            }}）
          </template>
        </template>
      </span>
      <span v-else-if="rule.supersedes_rule_id" class="pa-superseded"
        >该规则取代了此前的一条规则。</span
      >
      <span v-if="disputes.length" class="pa-dispute" :data-status="disputes[0]?.status">
        {{
          disputes[0]?.status === "upheld"
            ? "异议成立"
            : disputes[0]?.status === "withdrawn"
              ? "异议已撤回"
              : "存在争议"
        }}（{{ reasonLabel(disputes[0]?.reason_code) }}）：{{ disputes[0]?.statement }}
        <span class="pa-dispute-by">— {{ disputes[0]?.filed_by }}</span>
        <span v-if="disputes[0]?.resolution_note" class="pa-dispute-note">
          {{ disputes[0]?.resolution_note }}
        </span>
      </span>
      <span v-if="contradictions.length" class="pa-contradiction">
        现场记录与之不符：{{ contradictions[0]?.summary }}
      </span>
    </summary>

    <div class="pa-rule-body">
      <RouterLink
        :to="{
          path: '/contribute',
          query: { place: rule.place_id, zone: rule.zone_id, kind: 'check', target: rule.id },
        }"
        >核对这条告示</RouterLink
      >
      ·
      <RouterLink
        :to="{
          path: '/contribute',
          query: { place: rule.place_id, zone: rule.zone_id, kind: 'dispute', target: rule.id },
        }"
        >请求复核</RouterLink
      >
      <p class="pa-scope">
        {{ zoneName }}<template v-if="conditions.length"> · {{ conditions.join(" · ") }}</template>
        <template v-if="rule.last_verified_at">
          · 核验于 {{ formatTimestamp(rule.last_verified_at) }}</template
        >
      </p>

      <PlaceMediaList v-if="media.length" :items="media" :sources="sources" />

      <details class="pa-more">
        <summary>对这条提出异议</summary>
        <form class="pa-dispute-form" @submit.prevent="fileDispute">
          <select v-model="reason" aria-label="异议理由">
            <option v-for="item in reasons" :key="item.code" :value="item.code">
              {{ item.label }}
            </option>
          </select>
          <textarea
            v-model="statement"
            rows="3"
            placeholder="写清理由：你看到了什么、依据是什么（至少 10 个字）"
          ></textarea>
          <input v-model="filedBy" type="text" placeholder="署名（可选，例如：管理方 / 店长）" />
          <button type="submit" class="pa-secondary">生成异议包</button>
          <p v-if="filed" class="pa-scope">{{ filed }}</p>
        </form>
      </details>

      <details class="pa-more">
        <summary>来源与核验细节</summary>
        <dl class="pa-pairs">
          <div>
            <dt>规则层级</dt>
            <dd>{{ ruleLayerLabel(rule.rule_layer) }}</dd>
          </div>
          <div>
            <dt>强制程度</dt>
            <dd>{{ mandatoryLevelLabel(rule.mandatory_level) }}</dd>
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
    </div>
  </details>
</template>

<style scoped src="./RuleCard.css"></style>
