<script setup lang="ts">
import { computed, ref } from "vue";
import CommunityFeed from "./CommunityFeed.vue";
import PaIcon from "../../components/ui/PaIcon.vue";
import PlaceMediaList from "./PlaceMediaList.vue";
import type { PlaceBundle } from "../runtime";
import { datasetFileUrl } from "../runtime";
import { factTypeLabel, formatTimestamp, freshnessLabel } from "../labels";

const props = defineProps<{ bundle: PlaceBundle; preview: boolean }>();
defineEmits<{ show: [] }>();

/** Prototype timeline filters: 全部 / 动物观察 / 工作人员回应 / 设施相关. */
const categories = [
  { key: "all", label: "全部" },
  { key: "animal", label: "动物观察" },
  { key: "staff", label: "工作人员回应" },
  { key: "facility", label: "设施相关" },
] as const;
function categoryOf(type: string): string {
  if (/animal_present|presence_observed|access_(allowed|denied)|media_report_incident/.test(type))
    return "animal";
  if (
    /staff|condition_enforced|operator_statement|complaint_and_enforcement|enforcement_practice|official_reply/.test(
      type,
    )
  )
    return "staff";
  if (/facility|signage|ugc_guide|scope_divergence/.test(type)) return "facility";
  return "other";
}
const filter = ref<string>("all");
const types: Record<string, string> = {
  observed_animal_present: "动物观察",
  observed_staff_response: "工作人员回应",
  observed_rule_change: "规则变更线索",
};
const hasFilters = computed(
  () => new Set(props.bundle.reality.map((item) => categoryOf(item.fact_type))).size > 1,
);
const dayGroups = computed(() => {
  const groups = new Map<string, PlaceBundle["reality"]>();
  const records = [...props.bundle.reality].sort((a, b) =>
    b.observed_at.localeCompare(a.observed_at),
  );
  const visible = props.preview
    ? records.slice(0, 2)
    : records.filter(
        (item) => filter.value === "all" || categoryOf(item.fact_type) === filter.value,
      );
  for (const record of visible) {
    const day = record.observed_at.slice(0, 10);
    groups.set(day, [...(groups.get(day) ?? []), record]);
  }
  return [...groups.entries()].map(([day, items]) => ({ day, items }));
});
function dayLabel(day: string): string {
  const today = new Date();
  const local = (date: Date) =>
    `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(
      date.getDate(),
    ).padStart(2, "0")}`;
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const prefix = day === local(today) ? "今天 " : day === local(yesterday) ? "昨天 " : "";
  return prefix + day.slice(5).replace("-", "月") + "日";
}
function thumb(recordId: string): string | null {
  const item = mediaFor(recordId).find(
    (media) => media.media_type === "image" || Boolean(media.poster_url),
  );
  const file = item?.media_type === "image" ? item.url : item?.poster_url;
  return file ? datasetFileUrl(file) : null;
}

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
    <div
      v-if="!preview && hasFilters && bundle.reality.length"
      class="pa-reality-filters"
      role="group"
      aria-label="现场记录类型"
    >
      <button
        v-for="cat in categories"
        :key="cat.key"
        type="button"
        :class="{ active: filter === cat.key }"
        :aria-pressed="filter === cat.key"
        @click="filter = cat.key"
      >
        {{ cat.label }}
      </button>
    </div>
    <div v-for="group in dayGroups" :key="group.day" class="pa-day">
      <h3 class="pa-day-head">{{ dayLabel(group.day) }}</h3>
      <article v-for="record in group.items" :key="record.reality_id" class="pa-reality">
        <div class="pa-reality-when">
          <span class="pa-timeline-dot" aria-hidden="true"></span>
          <time :datetime="record.observed_at">{{
            record.observed_at.slice(11, 16) === "00:00"
              ? "当日"
              : record.observed_at.slice(11, 16) || "当日"
          }}</time>
        </div>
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
        <img
          v-if="thumb(record.reality_id)"
          class="pa-reality-thumb"
          :src="thumb(record.reality_id) ?? undefined"
          alt=""
          loading="lazy"
        />
      </article>
    </div>
  </section>
</template>

<style scoped src="./PlaceRealitySection.css"></style>
