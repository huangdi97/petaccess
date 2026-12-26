<script setup lang="ts">
/**
 * 空间 tab: each action is judged on its own. Allowed entry never implies
 * allowed dining or stay, so the four actions are evaluated separately.
 */
import { computed } from "vue";
import { evaluate, nowIso } from "@petaccess/domain-core";
import type { PlaceBundle } from "../runtime";
import { queryAnimal, setZone } from "../store";

const props = defineProps<{ bundle: PlaceBundle }>();
const emit = defineEmits<{ section: [section: string] }>();

const MATRIX = [
  { action: "enter", name: "进入" },
  { action: "dine", name: "随行用餐" },
  { action: "stay", name: "停留" },
  { action: "pass_through", name: "通过" },
] as const;
const VERDICT_LABELS: Record<string, string> = {
  MATCH: "允许",
  CONDITIONAL: "有条件",
  RESTRICTED: "限制",
  UNKNOWN: "待确认",
  CONFLICT: "冲突",
};
const matrix = computed(() => {
  const animal = queryAnimal.value;
  const placeId = props.bundle.place.place_id;
  return (props.bundle.zones ?? []).map((zone) => ({
    zone,
    cells: MATRIX.map((item) => {
      const status = animal
        ? evaluate(
            {
              animal,
              place_id: placeId,
              date_time: nowIso(),
              intended_action: item.action,
              zone_id: zone.zone_id,
              declared_role: null,
            },
            props.bundle.rules,
          ).status
        : "UNKNOWN";
      return { ...item, status, verdict: VERDICT_LABELS[status] ?? "待确认" };
    }),
  }));
});
</script>

<template>
  <section v-if="matrix.length" class="pa-block">
    <h2>各区域准入情况</h2>
    <p class="pa-scope">每种行为单独判断。允许进入不代表可以停留或随行用餐。</p>
    <div v-for="row in matrix" :key="row.zone.zone_id" class="zone-matrix">
      <strong>{{ row.zone.display_name }}</strong>
      <ul>
        <li v-for="cell in row.cells" :key="cell.action" :data-tone="cell.status">
          <span>{{ cell.name }}</span>
          <b>{{ cell.verdict }}</b>
        </li>
      </ul>
      <button
        type="button"
        class="pa-link"
        @click="
          setZone(row.zone.zone_id);
          emit('section', 'rules');
        "
      >
        查看本区规定
      </button>
    </div>
  </section>
</template>

<style scoped src="./PlaceZoneMatrix.css"></style>
