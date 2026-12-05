<script setup lang="ts">
/**
 * The published-facts half of the place page: rules, reality, facilities and
 * evidence. Split out of the page so both stay inside the engineering gate's
 * 200-line vue budget, and so the page keeps owning only identity, query
 * context and the individual judgement.
 */
import { computed } from "vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import type { PlaceBundle } from "../runtime";
import {
  actionLabel,
  conditionLabel,
  effectLabel,
  formatTimestamp,
  freshnessLabel,
  scopeLabel,
  sourceTypeLabel,
  directnessLabel,
} from "../labels";

const props = defineProps<{ bundle: PlaceBundle }>();

const placeRules = computed(() => props.bundle.rules.filter((rule) => rule.zone_id == null));
const zoneGroups = computed(() => {
  const groups = new Map<string, PlaceBundle["rules"]>();
  for (const rule of props.bundle.rules) {
    if (!rule.zone_id) continue;
    const list = groups.get(rule.zone_id) ?? [];
    list.push(rule);
    groups.set(rule.zone_id, list);
  }
  return [...groups.entries()].map(([zoneId, rules]) => ({
    zoneId,
    zoneName: zoneName(zoneId),
    rules,
  }));
});
/**
 * Every source this place actually stands on — rules, observations and published
 * media alike — in first-citation order. A cited source that is missing from the
 * dataset is kept as an explicit hole instead of silently vanishing.
 */
const citedSources = computed(() => {
  const ids: string[] = [];
  const push = (id: string | null | undefined) => {
    if (id && !ids.includes(id)) ids.push(id);
  };
  for (const rule of props.bundle.rules) push(rule.source_id);
  for (const record of props.bundle.reality) push(record.source_id);
  for (const media of props.bundle.media) push(media.source_id);
  return ids.map((id) => ({ id, source: sourceOf(id) }));
});

function sourceOf(sourceId: string | null | undefined) {
  return props.bundle.sources.find((source) => source.source_id === sourceId) ?? null;
}
function zoneName(zoneId: string | null): string {
  if (!zoneId) return "全场所";
  return (
    props.bundle.zones.find((zone) => zone.zone_id === zoneId)?.display_name ?? zoneId.slice(0, 8)
  );
}
</script>

<template>
  <div class="place-sections">
    <section class="pa-block">
      <h2><PaIcon :name="'shield'" size="sm" />规则</h2>
      <p v-if="bundle.rules.length === 0" class="pa-empty">
        该场所尚无已发布规则。没有规则不等于允许进入。
      </p>
      <div v-for="rule in placeRules" :key="rule.id" class="pa-rule">
        <p class="pa-rule-head">
          <span class="pa-tag">{{ scopeLabel(rule.animal_scope) }}</span>
          <span class="pa-tag">{{ actionLabel(rule.action) }}</span>
          <span class="pa-tag pa-tag-effect" :data-effect="rule.effect">{{
            effectLabel(rule.effect)
          }}</span>
          <span class="pa-tag">全场所</span>
        </p>
        <p v-if="(rule.conditions ?? []).length" class="pa-rule-conditions">
          条件：{{
            (rule.conditions ?? [])
              .map((condition) => conditionLabel(condition.condition_type))
              .join(" · ")
          }}
        </p>
        <p class="pa-rule-meta">
          {{ rule.rule_layer ?? "层级未记录"
          }}<template v-if="rule.mandatory_level"> · {{ rule.mandatory_level }}</template> · 生效
          {{ formatTimestamp(rule.effective_from) }} → {{ formatTimestamp(rule.effective_to) }} ·
          最后核验 {{ formatTimestamp(rule.last_verified_at) }}
        </p>
        <p v-if="sourceOf(rule.source_id)" class="pa-rule-source">
          来源：{{ sourceOf(rule.source_id)?.title }}（{{
            sourceTypeLabel(sourceOf(rule.source_id)?.source_type)
          }}， {{ directnessLabel(sourceOf(rule.source_id)?.directness) }}，检索于
          {{ formatTimestamp(sourceOf(rule.source_id)?.retrieved_at) }}）
          <a
            v-if="sourceOf(rule.source_id)?.url"
            :href="sourceOf(rule.source_id)?.url ?? '#'"
            target="_blank"
            rel="noopener noreferrer"
            >打开来源</a
          >
        </p>
      </div>

      <div v-for="group in zoneGroups" :key="group.zoneId" class="pa-zone-group">
        <h3>区域：{{ group.zoneName }}</h3>
        <div v-for="rule in group.rules" :key="rule.id" class="pa-rule">
          <p class="pa-rule-head">
            <span class="pa-tag">{{ scopeLabel(rule.animal_scope) }}</span>
            <span class="pa-tag">{{ actionLabel(rule.action) }}</span>
            <span class="pa-tag pa-tag-effect" :data-effect="rule.effect">{{
              effectLabel(rule.effect)
            }}</span>
            <span class="pa-tag">{{ group.zoneName }}</span>
          </p>
          <p v-if="(rule.conditions ?? []).length" class="pa-rule-conditions">
            条件：{{
              (rule.conditions ?? [])
                .map((condition) => conditionLabel(condition.condition_type))
                .join(" · ")
            }}
          </p>
          <p class="pa-rule-meta">
            {{ rule.rule_layer ?? "层级未记录" }} · 生效
            {{ formatTimestamp(rule.effective_from) }} →
            {{ formatTimestamp(rule.effective_to) }}
          </p>
        </div>
      </div>
    </section>

    <section class="pa-block">
      <h2><PaIcon :name="'eye'" size="sm" />现场事实</h2>
      <p v-if="bundle.reality.length === 0" class="pa-empty">
        该场所暂无已发布的现场记录。没有记录不等于从来没有动物出现，也不等于不允许。
      </p>
      <article v-for="record in bundle.reality" :key="record.reality_id" class="pa-reality">
        <p class="pa-reality-head">
          {{ record.summary || record.fact_type }}
          <span class="pa-tag">{{ freshnessLabel(record.freshness) }}</span>
        </p>
        <p class="pa-rule-meta">
          观察于 {{ formatTimestamp(record.observed_at) }} · 区域 {{ zoneName(record.zone_id) }} ·
          核验 {{ formatTimestamp(record.verified_at) }}
        </p>
        <p v-if="sourceOf(record.source_id)" class="pa-rule-source">
          来源：{{ sourceOf(record.source_id)?.title }}（{{
            sourceTypeLabel(sourceOf(record.source_id)?.source_type)
          }}）
          <a
            v-if="sourceOf(record.source_id)?.url"
            :href="sourceOf(record.source_id)?.url ?? '#'"
            target="_blank"
            rel="noopener noreferrer"
            >打开来源</a
          >
        </p>
        <p v-else class="pa-rule-source">来源未收录。没有来源的现场记录不会发布。</p>
      </article>
    </section>

    <section v-if="(bundle?.facilities ?? []).length" class="pa-block">
      <h2><PaIcon :name="'check-circle'" size="sm" />设施</h2>
      <ul class="pa-list-plain">
        <li v-for="facility in bundle?.facilities ?? []" :key="facility.facility_id">
          {{ facility.facility_type }} · 用途 {{ facility.purpose }} · 区域
          {{ zoneName(facility.zone_id) }}
          <template v-if="facility.notes"> · {{ facility.notes }}</template>
        </li>
      </ul>
    </section>

    <section class="pa-block">
      <h2><PaIcon :name="'document'" size="sm" />来源与证据</h2>
      <div v-for="entry in citedSources" :key="entry.id" class="pa-source">
        <p class="pa-source-title">{{ entry.source?.title ?? "来源未收录" }}</p>
        <p class="pa-rule-meta">
          {{ sourceTypeLabel(entry.source?.source_type) }} ·
          {{ directnessLabel(entry.source?.directness) }} · 发布主体
          {{ entry.source?.issuer ?? "未记录" }} · 发布
          {{ formatTimestamp(entry.source?.issued_at) }} · 检索
          {{ formatTimestamp(entry.source?.retrieved_at) }} · 权利
          {{ entry.source?.rights ?? "未标注" }}
        </p>
        <p v-if="entry.source?.issuer_verification === 'unverified_fixture'" class="pa-rule-meta">
          演示数据：该来源为虚构，链接不会指向真实页面。
        </p>
        <a
          v-if="entry.source?.url"
          :href="entry.source.url"
          target="_blank"
          rel="noopener noreferrer"
          >打开原始来源</a
        >
        <p v-else class="pa-rule-meta">该来源没有公开链接（如现场标识、内部通知）。</p>
      </div>
      <div v-for="evidence in bundle.evidence" :key="evidence.evidence_id" class="pa-evidence">
        <p>“{{ evidence.excerpt ?? "（未收录摘录）" }}”</p>
        <p class="pa-rule-meta">采集于 {{ formatTimestamp(evidence.captured_at) }}</p>
      </div>
    </section>
  </div>
</template>

<style scoped src="./PlaceDetailsSections.css"></style>
