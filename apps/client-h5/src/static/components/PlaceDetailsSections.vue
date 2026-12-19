<script setup lang="ts">
/**
 * The published-facts half of the place page: rules, reality, facilities and
 * evidence. Split out of the page so both stay inside the engineering gate's
 * 200-line vue budget, and so the page keeps owning only identity, query
 * context and the individual judgement.
 */
import { computed } from "vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import PlaceFacilities from "./PlaceFacilities.vue";
import RuleCard from "./RuleCard.vue";
import PlaceSourceList from "./PlaceSourceList.vue";
import PlaceMediaList from "./PlaceMediaList.vue";
import type { PlaceBundle } from "../runtime";
import { formatTimestamp } from "../labels";

const props = defineProps<{ bundle: PlaceBundle; section: string }>();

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
  for (const evidence of props.bundle.evidence) push(evidence.source_id);
  for (const source of props.bundle.sources) push(source.source_id);
  return ids.map((id) => ({ id, source: sourceOf(id) }));
});

function sourceOf(sourceId: string | null | undefined) {
  return props.bundle.sources.find((source) => source.source_id === sourceId) ?? null;
}
/**
 * Evidence bound to one target. A cover is decoration and never shows up here: a
 * pretty picture must not borrow the authority of a claim it does not document.
 */
function mediaFor(targetType: "rule" | "observation", targetId: string) {
  return props.bundle.media.filter(
    (item) =>
      item.role === "evidence" && item.target_type === targetType && item.target_id === targetId,
  );
}

function replacementFor(ruleId: string) {
  return props.bundle.rules.find((rule) => rule.supersedes_rule_id === ruleId) ?? null;
}

function disputesFor(ruleId: string) {
  return props.bundle.disputes.filter((dispute) => dispute.subject_id === ruleId);
}

function contradictionsFor(ruleId: string) {
  return props.bundle.reality.filter((record) => record.contradicts_rule_id === ruleId);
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
    <section v-show="section === 'rules'" id="q-rules" class="pa-block">
      <h2><PaIcon :name="'shield'" size="sm" />怎么规定的</h2>
      <p v-if="bundle.rules.length === 0" class="pa-empty">
        该场所尚无已发布规则。没有规则不等于允许进入。
      </p>
      <RuleCard
        v-for="rule in placeRules"
        :key="rule.id"
        :rule="rule"
        zone-name="全场所"
        :source="sourceOf(rule.source_id)"
        :sources="bundle.sources"
        :media="mediaFor('rule', rule.id)"
        :contradictions="contradictionsFor(rule.id)"
        :disputes="disputesFor(rule.id)"
        :replacement="replacementFor(rule.id)"
      />

      <div v-for="group in zoneGroups" :key="group.zoneId" class="pa-zone-group">
        <h3>区域：{{ group.zoneName }}</h3>
        <RuleCard
          v-for="rule in group.rules"
          :key="rule.id"
          :rule="rule"
          :zone-name="group.zoneName"
          :source="sourceOf(rule.source_id)"
          :sources="bundle.sources"
          :media="mediaFor('rule', rule.id)"
          :contradictions="contradictionsFor(rule.id)"
          :disputes="disputesFor(rule.id)"
          :replacement="replacementFor(rule.id)"
        />
      </div>
    </section>

    <section
      v-if="bundle.operatorStatements.length"
      v-show="section === 'rules'"
      id="q-operator"
      class="pa-block pa-operator"
    >
      <h2>管理方怎么说</h2>
      <div
        v-for="statement in bundle.operatorStatements"
        :key="statement.statement_id"
        class="pa-operator-statement"
      >
        <p class="pa-line">{{ statement.statement }}</p>
        <p class="pa-scope">
          — {{ statement.claimant }}（{{ statement.role }}）· 审核于
          {{ formatTimestamp(statement.decided_at).slice(0, 10) }}
        </p>
      </div>
    </section>

    <section v-show="section === 'spaces'" id="q-facilities" class="pa-block">
      <h2><PaIcon :name="'check-circle'" size="sm" />还需要什么条件</h2>
      <PlaceFacilities
        v-if="bundle.facilities.length"
        :items="bundle.facilities"
        :zone-name="zoneName"
      />
      <p v-else class="pa-empty">尚未收录相关设施。</p>
    </section>

    <section v-show="section === 'evidence'" id="q-sources" class="pa-block">
      <h2><PaIcon :name="'document'" size="sm" />依据从哪来</h2>
      <p v-if="!citedSources.length" class="pa-empty">该场所暂无已登记的来源。</p>
      <PlaceMediaList
        v-if="section === 'evidence'"
        :items="bundle.media.filter((item) => item.role === 'evidence')"
        :sources="bundle.sources"
      />
      <PlaceSourceList :entries="citedSources" :evidence="bundle.evidence" />
    </section>
  </div>
</template>

<style scoped src="./PlaceDetailsSections.css"></style>
