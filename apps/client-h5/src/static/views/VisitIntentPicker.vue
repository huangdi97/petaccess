<script setup lang="ts">
import type { IconName } from "@petaccess/design-tokens";
import PaIcon from "../../components/ui/PaIcon.vue";
/** 贡献第 1 步: what did you just discover? (ten prototype record types) */
defineProps<{
  intents: readonly { kind: string; label: string; hint: string; icon: IconName }[];
  chosen: string;
  count: number;
}>();
const emit = defineEmits<{
  pick: [kind: string];
  history: [];
  next: [];
}>();
</script>

<template>
  <section class="pa-intro" aria-labelledby="contrib-title">
    <p class="pa-step-progress" aria-label="当前步骤">1 / 4</p>
    <h1 id="contrib-title">你刚刚发现了什么？</h1>
    <div class="pa-intent-list">
      <button
        v-for="item in intents"
        :key="item.kind"
        type="button"
        class="pa-intent"
        :class="{ selected: chosen === item.kind }"
        :aria-pressed="chosen === item.kind"
        @click="emit('pick', item.kind)"
      >
        <span class="pa-intent-icon"><PaIcon :name="item.icon" :size="20" /></span>
        <span
          >{{ item.label }}<small>{{ item.hint }}</small></span
        >
      </button>
    </div>
    <div class="row">
      <button type="button" @click="emit('history')">我的记录 · {{ count }}</button>
      <button type="button" class="main" :disabled="!chosen" @click="emit('next')">下一步</button>
    </div>
  </section>
</template>
