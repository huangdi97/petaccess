<script setup lang="ts">
/**
 * The city card: what is actually in this city right now, and where it sits
 * across districts. Deliberately not a map — the dataset holds no coordinates,
 * and a drawn map would imply a precision we do not have. When a licensed city
 * photograph exists, it slots in behind `.pa-city-card-photo`.
 */
import { computed } from "vue";

const props = defineProps<{
  cityName: string;
  placeCount: number;
  ruleCount: number;
  sourceCount: number;
  areas: { id: string; name: string; count: number }[];
  isFixture: boolean;
}>();

const maxCount = computed(() => Math.max(1, ...props.areas.map((area) => area.count)));
</script>

<template>
  <section class="pa-city-card">
    <div class="pa-city-card-photo" aria-hidden="true"></div>
    <div class="pa-city-card-body">
      <p class="pa-city-card-eyebrow">当前城市</p>
      <p class="pa-city-card-name">{{ props.cityName }}</p>
      <p class="pa-city-card-counts">
        {{ props.placeCount }} 个场所 · {{ props.ruleCount }} 条规则 ·
        {{ props.sourceCount }} 个来源
      </p>
      <ul v-if="props.areas.length" class="pa-area-bars">
        <li v-for="area in props.areas" :key="area.id">
          <span class="pa-area-name">{{ area.name }}</span>
          <span class="pa-area-track">
            <span
              class="pa-area-fill"
              :style="{ width: `${Math.round((area.count / maxCount) * 100)}%` }"
            ></span>
          </span>
          <span class="pa-area-count">{{ area.count }}</span>
        </li>
      </ul>
      <p v-if="props.isFixture" class="pa-city-card-note">
        演示数据：这些是虚构场所，不代表真实城市状态。
      </p>
    </div>
  </section>
</template>
