<script setup lang="ts">
/**
 * Desktop preview beside the results: enough to decide whether to open the place
 * without another navigation. It shows only what the dataset actually holds.
 */
import { computed } from "vue";
import { useRouter } from "vue-router";
import { actionLabel, categoryLabel } from "../labels";
import type { PlaceRecord } from "@petaccess/static-data";

const props = defineProps<{
  place: PlaceRecord | null;
  stats: Record<string, { rules: number; reality: number; lastObservedAt: string | null }>;
  counts: Record<string, { applicable: number; conditional: number; prohibited: number }> | null;
  action: string;
}>();

const router = useRouter();

const verdict = computed(() => {
  if (!props.place) return null;
  const summary = props.counts?.[props.place.place_id];
  if (!summary || !summary.applicable) return null;
  if (summary.prohibited > 0) return { effect: "prohibited", label: "禁止" };
  if (summary.conditional > 0) return { effect: "conditional", label: "有条件" };
  return { effect: "allowed", label: "允许" };
});

const stat = computed(() => (props.place ? props.stats[props.place.place_id] : null));
</script>

<template>
  <aside v-if="props.place" class="pa-preview">
    <p class="pa-preview-eyebrow">
      {{ categoryLabel(props.place.category) }}
      <template v-if="props.place.administrative_area_name">
        · {{ props.place.administrative_area_name }}
      </template>
    </p>
    <h2 class="pa-preview-name">{{ props.place.display_name }}</h2>

    <p v-if="verdict" class="pa-verdict-chip" :data-effect="verdict.effect">
      {{ actionLabel(props.action) }}：{{ verdict.label }}
    </p>
    <p v-else class="pa-fine">未指定动物语境，不给出个体结论</p>

    <dl class="pa-pairs">
      <div>
        <dt>规则</dt>
        <dd>{{ stat?.rules ?? 0 }} 条</dd>
      </div>
      <div>
        <dt>现场记录</dt>
        <dd>{{ stat?.reality ?? 0 }} 条</dd>
      </div>
      <div>
        <dt>最近观察</dt>
        <dd>{{ stat?.lastObservedAt?.slice(0, 10) ?? "未记录" }}</dd>
      </div>
      <div>
        <dt>坐标</dt>
        <dd>{{ props.place.location ? "已有坐标" : "未收录" }}</dd>
      </div>
    </dl>

    <button type="button" class="pa-primary" @click="router.push(`/place/${props.place.place_id}`)">
      查看详情
    </button>
  </aside>
</template>
