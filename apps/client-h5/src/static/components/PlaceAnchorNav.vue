<script setup lang="ts">
/**
 * Jump to a question instead of scrolling a long page. Sections further down sit
 * inside a fold, so the fold opens first and the jump runs on the next frame.
 */
const sections = [
  { id: "q-verdict", label: "能不能进" },
  { id: "q-context", label: "你的情况" },
  { id: "q-rules", label: "怎么规定的" },
  { id: "q-operator", label: "管理方怎么说" },
  { id: "q-reality", label: "亲眼见过吗" },
  { id: "q-facilities", label: "条件" },
  { id: "q-sources", label: "依据" },
];

function scrollTo(id: string): void {
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
    return;
  }
  for (const fold of document.querySelectorAll("details.pa-fold")) {
    fold.setAttribute("open", "");
  }
  requestAnimationFrame(() => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
</script>

<template>
  <nav class="pa-anchor-nav" aria-label="跳到某一段">
    <button
      v-for="section in sections"
      :key="section.id"
      type="button"
      class="pa-anchor"
      @click="scrollTo(section.id)"
    >
      {{ section.label }}
    </button>
  </nav>
</template>
