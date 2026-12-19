<script setup lang="ts">
import { queryIntent } from "../catalog";
import { state } from "../store";
import PaIcon from "../../components/ui/PaIcon.vue";
defineProps<{ compact?: boolean }>();
const tasks = [
  { id: "avoid", title: "希望避开宠物", note: "查普通犬限制区域", icon: "shield" },
  { id: "take", title: "携宠出行", note: "查准入条件", icon: "location" },
  { id: "service", title: "服务犬通行", note: "单独查询服务犬", icon: "document" },
  { id: "record", title: "查看现场", note: "看近期观察记录", icon: "eye" },
] as const;
function active(id: string) {
  if (state.observedOnly) return id === "record";
  if (state.queryRole === "personal_coexistence_preference") return id === "avoid";
  if (state.queryRole === "with_animal")
    return state.animalChoice === "service_dog" ? id === "service" : id === "take";
  return false;
}
</script>
<template>
  <div class="intents" :class="{ compact }" role="group" aria-label="想了解什么">
    <button
      v-for="task in tasks"
      :key="task.id"
      :aria-pressed="active(task.id)"
      @click="queryIntent(active(task.id) ? 'all' : task.id)"
    >
      <PaIcon :name="task.icon" :size="24" /><span
        >{{ task.title }}<small>{{ task.note }}</small></span
      >
    </button>
  </div>
</template>
<style scoped>
.intents {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
  margin: 22px 0;
}
button {
  font: inherit;
  font-size: 16px;
  font-weight: 650;
  color: var(--text);
  text-align: left;
  display: flex;
  align-items: center;
  gap: 14px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 14px;
  background: var(--pa-color-surface);
  padding: 16px 18px;
  cursor: pointer;
}
button:hover,
button[aria-pressed="true"] {
  border-color: var(--accent);
  background: var(--pa-color-accent-weak);
}
small {
  display: block;
  font-weight: 400;
  color: var(--muted);
  font-size: 13px;
  margin-top: 3px;
}
.pa-icon {
  color: var(--accent);
  flex-shrink: 0;
}
@media (max-width: 820px) {
  .intents {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
    margin: 14px 0;
  }
  button {
    padding: 11px 10px;
    gap: 9px;
    font-size: 15px;
  }
  small {
    font-size: 12px;
  }
}
@media (max-width: 750px) {
  .compact button {
    min-height: 44px;
    padding: 8px;
  }
  .compact small {
    display: none;
  }
}
@media (max-width: 365px) {
  button {
    font-size: 14px;
    padding: 10px 6px;
    gap: 4px;
  }
  small {
    font-size: 11px;
  }
}
</style>
