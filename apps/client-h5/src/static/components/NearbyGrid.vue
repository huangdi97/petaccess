<script setup lang="ts">
/**
 * Nearby places as cards: the shape the boards show, minus photographs we do not
 * have. A category block carries the colour, the verdict carries the decision,
 * and distance appears only when both the visitor's position and the place's
 * coordinates are known.
 */
import { computed } from "vue";
import { useRouter } from "vue-router";
import { actionLabel, categoryLabel } from "../labels";
import { distanceFor, locate, locating, locationNote, origin } from "../geo";
import type { PlaceRecord } from "@petaccess/static-data";

const props = defineProps<{
  places: PlaceRecord[];
  stats: Record<string, { rules: number; reality: number; lastObservedAt: string | null }>;
  counts: Record<string, { applicable: number; conditional: number; prohibited: number }> | null;
  action: string;
}>();

const router = useRouter();

function verdictFor(place: PlaceRecord): { effect: string; label: string } | null {
  const summary = props.counts?.[place.place_id];
  if (!summary || !summary.applicable) return null;
  if (summary.prohibited > 0) return { effect: "prohibited", label: "禁止" };
  if (summary.conditional > 0) return { effect: "conditional", label: "有条件" };
  return { effect: "allowed", label: "允许" };
}

/** Nearest first once we have a position; otherwise the dataset order. */
const cards = computed(() =>
  [...props.places]
    .map((place) => ({ place, distance: distanceFor(place) }))
    .sort((a, b) => (a.distance ?? 1e9) - (b.distance ?? 1e9))
    .slice(0, 4),
);
</script>

<template>
  <section class="pa-nearby">
    <header class="pa-nearby-head">
      <h2>附近的场所</h2>
      <button type="button" class="pa-link" :disabled="locating" @click="locate">
        {{ locating ? "定位中…" : origin ? "重新定位" : "用我的位置排序" }}
      </button>
    </header>
    <p v-if="locationNote" class="pa-fine">{{ locationNote }}</p>

    <ul class="pa-nearby-grid">
      <li v-for="card in cards" :key="card.place.place_id">
        <button type="button" class="pa-card" @click="router.push(`/place/${card.place.place_id}`)">
          <span
            class="pa-card-media"
            :data-category="card.place.category"
            aria-hidden="true"
          ></span>
          <span class="pa-card-body">
            <span class="pa-card-title">{{ card.place.display_name }}</span>
            <span class="pa-card-meta">
              {{ categoryLabel(card.place.category) }}
              <template v-if="card.place.administrative_area_name">
                · {{ card.place.administrative_area_name }}</template
              >
              <template v-if="card.distance !== null"> · {{ card.distance }} km</template>
            </span>
            <span class="pa-card-facts">
              <span
                v-if="verdictFor(card.place)"
                class="pa-verdict-chip"
                :data-effect="verdictFor(card.place)?.effect"
              >
                {{ actionLabel(props.action) }}：{{ verdictFor(card.place)?.label }}
              </span>
              <span v-else class="pa-fine">未指定语境</span>
              <span class="pa-fine">
                {{ props.stats[card.place.place_id]?.rules ?? 0 }} 条规则 ·
                {{ props.stats[card.place.place_id]?.reality ?? 0 }} 条现场
              </span>
            </span>
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>
