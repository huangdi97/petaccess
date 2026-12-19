<script setup lang="ts">
const current = defineModel<string>({ required: true });
const sections = [
  { id: "overview", label: "概览" },
  { id: "spaces", label: "空间" },
  { id: "rules", label: "规则" },
  { id: "reality", label: "现场" },
  { id: "evidence", label: "证据" },
];
</script>

<template>
  <nav class="place-tabs" aria-label="场所详情">
    <button
      v-for="item in sections"
      :key="item.id"
      type="button"
      :data-section="item.id"
      :aria-pressed="current === item.id"
      @click="current = item.id"
    >
      {{ item.label }}
    </button>
  </nav>
</template>

<style scoped>
.place-tabs {
  display: flex;
  gap: 28px;
  border-bottom: 1px solid var(--pa-color-border-subtle);
}
.place-tabs button {
  min-height: 48px;
  min-width: 44px;
  padding: 0 4px;
  background: transparent;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  border-bottom: 3px solid transparent;
  font-size: 16px;
  color: var(--pa-color-text-muted);
  cursor: pointer;
}
.place-tabs button[aria-pressed="true"] {
  color: var(--pa-color-accent);
  border-bottom-color: currentColor;
  font-weight: 650;
}
.place-tabs button:hover {
  color: var(--pa-color-accent);
}
@media (max-width: 640px) {
  .place-tabs {
    justify-content: space-between;
    gap: 0;
  }
}
</style>
