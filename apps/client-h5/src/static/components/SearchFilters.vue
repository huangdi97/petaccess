<script setup lang="ts">
/**
 * Search filters: an area from the loaded city, and a verdict that only means
 * something once an animal context exists. The view was over the size gate, and
 * this block is self-contained anyway.
 */
export interface AreaOption {
  id: string;
  name: string;
}

const props = defineProps<{
  areas: AreaOption[];
  areaId: string | null;
  conclusion: "all" | "allowed" | "conditional" | "prohibited";
  canFilterByConclusion: boolean;
}>();

const emit = defineEmits<{
  area: [value: string];
  conclusion: [value: "all" | "allowed" | "conditional" | "prohibited"];
}>();

const conclusionOptions = [
  { value: "all", label: "全部" },
  { value: "allowed", label: "允许" },
  { value: "conditional", label: "有条件" },
  { value: "prohibited", label: "禁止" },
] as const;
</script>

<template>
  <div class="pa-filters">
    <label class="pa-field">
      <span>区域</span>
      <select
        :value="props.areaId ?? ''"
        @change="emit('area', ($event.target as HTMLSelectElement).value)"
      >
        <option value="">全部区域</option>
        <option v-for="area in props.areas" :key="area.id" :value="area.id">{{ area.name }}</option>
      </select>
    </label>
    <div class="pa-chips" role="group" aria-label="按结论筛选">
      <button
        v-for="option in conclusionOptions"
        :key="option.value"
        type="button"
        class="pa-chip"
        :class="{ 'is-on': props.conclusion === option.value }"
        :disabled="!props.canFilterByConclusion && option.value !== 'all'"
        @click="emit('conclusion', option.value)"
      >
        {{ option.label }}
      </button>
    </div>
    <p v-if="!props.canFilterByConclusion" class="pa-fine">选「带动物出门」后，才能按结论筛选。</p>
  </div>
</template>

<style scoped src="./SearchFilters.css"></style>
