<script setup lang="ts">
/**
 * Four ways in, matching what people actually arrive asking: is anyone there,
 * can I go indoors, can I eat there, what are the rules.
 */
const props = defineProps<{
  observedOnly: boolean;
  category: string | null;
}>();

const emit = defineEmits<{
  observed: [];
  category: [value: string];
  all: [];
}>();
</script>

<template>
  <div class="pa-quick" role="group" aria-label="快速入口">
    <button type="button" class="pa-quick-item" @click="emit('observed')">
      <span class="pa-quick-icon">◎</span>
      <span>现场情况</span>
      <span class="pa-quick-note">{{ props.observedOnly ? "已筛选" : "有现场记录" }}</span>
    </button>
    <button type="button" class="pa-quick-item" @click="emit('category', 'mall')">
      <span class="pa-quick-icon">▢</span>
      <span>室内空间</span>
      <span class="pa-quick-note">{{ props.category === "mall" ? "已筛选" : "商场·书店" }}</span>
    </button>
    <button type="button" class="pa-quick-item" @click="emit('category', 'restaurant')">
      <span class="pa-quick-icon">＃</span>
      <span>餐饮区域</span>
      <span class="pa-quick-note">{{
        props.category === "restaurant" ? "已筛选" : "餐厅·咖啡馆"
      }}</span>
    </button>
    <button type="button" class="pa-quick-item" @click="emit('all')">
      <span class="pa-quick-icon">☰</span>
      <span>完整规则</span>
      <span class="pa-quick-note">全部场所</span>
    </button>
  </div>
</template>
