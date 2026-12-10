<script setup lang="ts">
/**
 * Field facts come first: a rule says what a venue claims, an observation says
 * what someone saw. Putting the observation above the rule is a product
 * decision, not a layout accident.
 */
import { computed } from "vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import PlaceMediaList from "./PlaceMediaList.vue";
import type { PlaceBundle } from "../runtime";
import { formatTimestamp, freshnessLabel } from "../labels";

const props = defineProps<{ bundle: PlaceBundle }>();

/** Observations read as a timeline: one heading per day, newest first. */
const dayGroups = computed(() => {
  const groups = new Map<string, PlaceBundle["reality"]>();
  const sorted = [...props.bundle.reality].sort((a, b) =>
    a.observed_at < b.observed_at ? 1 : a.observed_at > b.observed_at ? -1 : 0,
  );
  for (const record of sorted) {
    const day = record.observed_at.slice(0, 10);
    groups.set(day, [...(groups.get(day) ?? []), record]);
  }
  return [...groups.entries()].map(([day, records]) => ({ day, records }));
});

function zoneName(zoneId: string | null | undefined): string {
  if (!zoneId) return "全园";
  return props.bundle.zones.find((zone) => zone.zone_id === zoneId)?.display_name ?? "未记录区域";
}

function sourceOf(sourceId: string | null | undefined) {
  return props.bundle.sources.find((source) => source.source_id === sourceId) ?? null;
}

function mediaFor(targetType: "rule" | "observation", targetId: string) {
  return props.bundle.media.filter(
    (item) =>
      item.role === "evidence" && item.target_type === targetType && item.target_id === targetId,
  );
}
</script>

<template>
  <section id="q-reality" class="pa-block">
    <h2><PaIcon :name="'eye'" size="sm" />有人亲眼见过吗</h2>
    <p v-if="bundle.reality.length === 0" class="pa-empty">
      该场所暂无已发布的现场记录。没有记录不等于从来没有动物出现，也不等于不允许。
    </p>
    <div v-for="group in dayGroups" :key="group.day" class="pa-day">
      <h3 class="pa-day-head">{{ group.day }}</h3>
      <article v-for="record in group.records" :key="record.reality_id" class="pa-reality">
        <p class="pa-verdict">
          <span class="pa-verdict-effect">{{ record.summary || record.fact_type }}</span>
        </p>
        <p v-if="record.contradicts_rule_id" class="pa-contradiction">
          与规则不符：现场发现，不是规则本身。
        </p>
        <p class="pa-scope">
          {{ freshnessLabel(record.freshness) }} · {{ zoneName(record.zone_id) }} · 观察于
          {{ formatTimestamp(record.observed_at) }}
        </p>
        <PlaceMediaList
          :items="mediaFor('observation', record.reality_id)"
          :sources="bundle.sources"
        />
        <details class="pa-more">
          <summary>来源与核验</summary>
          <p class="pa-scope">核验于 {{ formatTimestamp(record.verified_at) }}</p>
          <p v-if="sourceOf(record.source_id)" class="pa-scope">
            来源：
            <a
              v-if="sourceOf(record.source_id)?.url"
              :href="sourceOf(record.source_id)?.url ?? '#'"
              target="_blank"
              rel="noopener noreferrer"
              >{{ sourceOf(record.source_id)?.title }}</a
            >
            <template v-else>{{ sourceOf(record.source_id)?.title }}（无公开链接）</template>
          </p>
          <p v-else class="pa-scope">来源未收录。没有来源的现场记录不会发布。</p>
        </details>
      </article>
    </div>
  </section>
</template>
