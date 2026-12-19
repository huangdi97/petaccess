<script setup lang="ts">
import { computed, ref } from "vue";
import CommunityFeed from "./CommunityFeed.vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import PlaceMediaList from "./PlaceMediaList.vue";
import type { PlaceBundle } from "../runtime";
import { factTypeLabel, formatTimestamp, freshnessLabel } from "../labels";

const props = defineProps<{ bundle: PlaceBundle; preview: boolean }>();
defineEmits<{ show: [] }>();

const filter = ref("");
const types: Record<string, string> = {
  observed_animal_present: "动物观察",
  observed_staff_response: "工作人员回应",
  observed_rule_change: "规则变更线索",
};
const filters = computed(() => [...new Set(props.bundle.reality.map((item) => item.fact_type))]);
const dayGroups = computed(() => {
  const groups = new Map<string, PlaceBundle["reality"]>();
  const records = [...props.bundle.reality].sort((a, b) =>
    b.observed_at.localeCompare(a.observed_at),
  );
  const visible = props.preview
    ? records.slice(0, 2)
    : records.filter((item) => !filter.value || filter.value === item.fact_type);
  for (const record of visible) {
    const day = record.observed_at.slice(0, 10);
    groups.set(day, [...(groups.get(day) ?? []), record]);
  }
  return [...groups.entries()].map(([day, items]) => ({ day, items }));
});

function zoneName(zoneId: string | null) {
  return props.bundle.zones.find((zone) => zone.zone_id === zoneId)?.display_name ?? "区域未注明";
}
function sourceOf(sourceId: string | null) {
  return props.bundle.sources.find((source) => source.source_id === sourceId);
}
function mediaFor(id: string) {
  return props.bundle.media.filter(
    (item) =>
      item.role === "evidence" && item.target_type === "observation" && item.target_id === id,
  );
}
</script>

<template>
  <section id="q-reality" class="pa-block" :class="{ 'is-preview': preview }">
    <h2>
      {{ preview ? "最近现场" : "现场记录" }}
      <button
        v-if="preview && bundle.reality.length"
        type="button"
        class="pa-link"
        @click="$emit('show')"
      >
        查看全部 <PaIcon name="arrow-right" size="sm" />
      </button>
    </h2>
    <CommunityFeed :bundle="bundle" />
    <p v-if="!bundle.reality.length" class="pa-scope">
      资料包暂无现场记录，无法据此判断是否有动物出现。
    </p>
    <p v-else-if="!preview" class="pa-scope">现场记录只描述当时所见，不改变准入规则。</p>
    <label v-if="!preview && filters.length > 1"
      >记录类型
      <select v-model="filter">
        <option value="">全部</option>
        <option v-for="type in filters" :key="type" :value="type">
          {{ types[type] || factTypeLabel(type) }}
        </option>
      </select>
    </label>
    <div v-for="group in dayGroups" :key="group.day" class="pa-day">
      <h3 class="pa-day-head">{{ group.day }}</h3>
      <article v-for="record in group.items" :key="record.reality_id" class="pa-reality">
        <time :datetime="record.observed_at">{{
          record.observed_at.slice(11, 16) === "00:00"
            ? "当日"
            : record.observed_at.slice(11, 16) || "当日"
        }}</time>
        <div>
          <strong>{{
            record.summary || types[record.fact_type] || factTypeLabel(record.fact_type)
          }}</strong>
          <p class="pa-scope">
            {{ zoneName(record.zone_id) }} · {{ freshnessLabel(record.freshness) }}
          </p>
          <p class="pa-scope">
            {{
              /^(observed_|presence_observed|access_|staff_|signage_)/.test(record.fact_type)
                ? "观察记录"
                : "参考材料 · 非用户现场目击"
            }}
            ·
            <RouterLink
              :to="{
                path: '/contribute',
                query: {
                  place: bundle.place.place_id,
                  zone: record.zone_id,
                  target: record.reality_id,
                  kind: 'difference',
                },
              }"
              >纠错</RouterLink
            >
          </p>
          <p v-if="record.contradicts_rule_id" class="pa-contradiction">
            与记录关联的规则不符，需单独核实。
          </p>
          <details v-if="!preview">
            <summary>来源与核验</summary>
            <p class="pa-scope">
              {{
                record.verified_at
                  ? "核验于 " + formatTimestamp(record.verified_at)
                  : "核验时间未记录"
              }}
              ·
              <a
                v-if="sourceOf(record.source_id)?.url"
                :href="sourceOf(record.source_id)?.url ?? undefined"
                target="_blank"
                rel="noopener noreferrer"
                >{{ sourceOf(record.source_id)?.title }}</a
              >
              <span v-else
                >{{ sourceOf(record.source_id)?.title ?? "来源未收录" }}（无公开链接）</span
              >
            </p>
          </details>
          <PlaceMediaList
            v-if="!preview && mediaFor(record.reality_id).length"
            :items="mediaFor(record.reality_id)"
            :sources="bundle.sources"
          />
        </div>
      </article>
    </div>
  </section>
</template>

<style scoped src="./PlaceRealitySection.css"></style>
