<script setup lang="ts">
/**
 * 设置查询条件 — the prototype's query dialog.
 *
 * Four intents (浏览全部规则 / 尽量避开宠物 / 携宠出行 / 服务犬通行) replace the
 * old task cards on the home page, plus 查询对象 / 行动 / 空间范围 selects.
 * Nothing here decides anything: the intents only set the query context that
 * the domain evaluator reads.
 */
import { computed, ref } from "vue";
import { RULE_ACTIONS, type RuleAction } from "@petaccess/domain-core";
import {
  state,
  notify,
  setAction,
  setAnimalChoice,
  setQueryRole,
  type AnimalChoice,
} from "../store";
import { queryIntent } from "../catalog";
import { actionLabel } from "../labels";

const emit = defineEmits<{ close: [] }>();

const INTENTS = [
  { id: "all", title: "浏览全部规则", note: "按动物和行为查看公开规则。" },
  { id: "avoid", title: "尽量避开宠物", note: "仅筛选有明文限制的区域，无法保证现场没有动物。" },
  { id: "take", title: "携宠出行", note: "核实牵绳、入包和分区要求。" },
  { id: "service", title: "服务犬通行", note: "只查询服务犬专项依据，不套用普通宠物规定。" },
] as const;

const currentIntent = computed<"all" | "avoid" | "take" | "service">(() => {
  if (state.queryRole === "personal_coexistence_preference") return "avoid";
  if (state.queryRole === "with_animal") {
    return state.animalChoice === "service_dog" ? "service" : "take";
  }
  return "all";
});
const note = computed(
  () => INTENTS.find((item) => item.id === currentIntent.value)?.note ?? INTENTS[0].note,
);

const animal = ref<AnimalChoice>(state.animalChoice === "profile" ? "dog" : state.animalChoice);
const action = ref<RuleAction>(state.action);
const zone = ref<string>("");
const zones = computed(() => state.bundle?.zones ?? []);

function pick(id: (typeof INTENTS)[number]["id"]): void {
  if (id === "all") {
    queryIntent("all");
    return;
  }
  if (id === "avoid") {
    queryIntent("avoid");
    return;
  }
  if (id === "service") {
    queryIntent("service");
    animal.value = "service_dog";
    return;
  }
  queryIntent("take");
}

function apply(): void {
  // Only a with-animal query carries an animal choice; "avoid" and "browse"
  // must not be silently upgraded to 携宠出行 by the evaluator.
  if (currentIntent.value === "take" || currentIntent.value === "service") {
    setAnimalChoice(animal.value);
  }
  setAction(action.value);
  state.zoneId = zone.value || null;
  notify("已更新查询条件");
  emit("close");
}

function reset(): void {
  queryIntent("all");
  animal.value = "dog";
  action.value = "enter";
  zone.value = "";
  setAnimalChoice("dog");
  setAction("enter");
  state.zoneId = null;
  notify("已重置查询条件");
}
</script>

<template>
  <div
    class="pa-query-veil"
    role="dialog"
    aria-modal="true"
    aria-label="设置查询条件"
    @click.self="emit('close')"
  >
    <section class="pa-query-dialog">
      <div class="pa-query-head">
        <h2>设置查询条件</h2>
        <button type="button" class="pa-query-close" aria-label="关闭" @click="emit('close')">
          ×
        </button>
      </div>

      <div class="pa-query-intents" role="group" aria-label="查询方式">
        <button
          v-for="item in INTENTS"
          :key="item.id"
          type="button"
          :class="{ 'is-chosen': currentIntent === item.id }"
          :aria-pressed="currentIntent === item.id"
          @click="pick(item.id)"
        >
          {{ item.title }}
        </button>
      </div>
      <p class="pa-query-note">{{ note }}</p>

      <label class="pa-query-field">
        <span>查询对象</span>
        <select v-model="animal" aria-label="查询对象">
          <option value="dog">普通犬</option>
          <option value="cat">猫</option>
          <option value="service_dog">工作中的服务犬</option>
        </select>
      </label>

      <label class="pa-query-field">
        <span>行动</span>
        <select v-model="action" aria-label="行动">
          <option v-for="item in RULE_ACTIONS" :key="item" :value="item">
            {{ actionLabel(item) }}
          </option>
        </select>
      </label>

      <label class="pa-query-field">
        <span>空间范围</span>
        <select v-model="zone" aria-label="空间范围">
          <option value="">全部区域</option>
          <option v-for="item in zones" :key="item.zone_id" :value="item.zone_id">
            {{ item.display_name }}
          </option>
        </select>
      </label>

      <div class="pa-query-actions">
        <button type="button" class="pa-query-btn" @click="reset">重置</button>
        <button type="button" class="pa-query-btn pa-query-btn-strong" @click="apply">
          应用条件
        </button>
      </div>
    </section>
  </div>
</template>

<style scoped>
.pa-query-veil {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
  background-color: color-mix(in srgb, var(--pa-color-text-primary) 45%, transparent);
}
.pa-query-dialog {
  width: min(460px, 100%);
  max-height: 90vh;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 20px;
  border-radius: 12px;
  background: var(--pa-color-bg-app);
  box-shadow: 0 12px 32px var(--pa-color-border-warm);
}
.pa-query-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
.pa-query-head h2 {
  margin: 0;
  font-size: 18px;
}
.pa-query-close {
  width: 44px;
  height: 44px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 50%;
  background: var(--pa-color-bg-surface);
  font-size: 20px;
  color: var(--pa-color-text-muted);
  cursor: pointer;
}
.pa-query-intents {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}
.pa-query-intents button {
  min-height: 44px;
  padding: 8px 12px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 10px;
  background: var(--pa-color-bg-surface);
  font-size: 14px;
  color: var(--pa-color-text-primary);
  cursor: pointer;
}
.pa-query-intents button.is-chosen {
  border-color: var(--pa-color-accent);
  background: var(--pa-color-accent-weak);
  color: var(--pa-color-accent);
  font-weight: 600;
}
.pa-query-note {
  margin: 0;
  font-size: 13px;
  line-height: 1.55;
  color: var(--pa-color-text-muted);
}
.pa-query-field {
  display: grid;
  gap: 4px;
  font-size: 13px;
  color: var(--pa-color-text-muted);
}
.pa-query-field select {
  min-height: 44px;
  padding: 0 8px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 8px;
  background: var(--pa-color-bg-surface);
  font-size: 14px;
  color: var(--pa-color-text-primary);
}
.pa-query-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}
.pa-query-btn {
  min-height: 44px;
  padding: 10px 18px;
  border: 1px solid var(--pa-color-border-subtle);
  border-radius: 8px;
  background: var(--pa-color-bg-surface);
  font-size: 14px;
  color: var(--pa-color-text-primary);
  cursor: pointer;
}
.pa-query-btn-strong {
  flex: 1;
  border-color: var(--pa-color-accent);
  background: var(--pa-color-accent);
  color: var(--pa-color-bg-app);
}
</style>
