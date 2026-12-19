<script setup lang="ts">
import { computed } from "vue";
import {
  fact,
  visitKinds,
  origins,
  seenAnimals,
  privateOnly,
  type VisitFact,
} from "@petaccess/storage-adapters";
import type { CityDataset } from "@petaccess/static-data";
import { actionLabel, effectLabel, scopeLabel } from "../labels";
defineEmits<{ remove: [] }>();
const item = defineModel<VisitFact>({ required: true });
const props = defineProps<{
  city: CityDataset | null;
  place: string;
  number: number;
}>();
const options = computed(() => visitKinds.find((k) => k.key === item.value.kind)?.choices);
const zones = computed(() => props.city?.zones.filter((z) => z.place_id === props.place));
function change(e: Event) {
  const f = item.value,
    key = (e.target as HTMLSelectElement).value;
  Object.assign(f, fact(f.id, key), { zone: f.zone, area: f.area });
}
</script>
<template>
  <article>
    <div class="row">
      <b>记录 {{ number }}</b>
      <select aria-label="记录类型" :value="item.kind" @change="change">
        <option
          v-for="k in visitKinds"
          :key="k.key"
          :value="k.key"
          :disabled="(k.key === 'check' && !place) || (k.key === 'new' && !!place)"
        >
          {{ k.label }}
        </option></select
      ><button @click="$emit('remove')">移除</button>
    </div>
    <label v-if="item.kind === 'check'"
      >核对哪条规则
      <select v-model="item.target">
        <option value="">请选择</option>
        <option
          v-for="r in city?.rules.filter((r) => r.place_id === place)"
          :key="r.id"
          :value="r.id"
        >
          {{ zones?.find((z) => z.zone_id === r.zone_id)?.display_name || "场所" }} ·
          {{ scopeLabel(r.animal_scope) }} · {{ actionLabel(r.action) }} ·
          {{ effectLabel(r.effect) }}
        </option>
      </select></label
    >
    <small v-else-if="item.target">已关联原记录 {{ item.target.slice(0, 8) }}</small>
    <div class="chips">
      <button
        v-for="choice in options"
        :key="choice"
        :aria-pressed="item.answer === choice"
        @click="item.answer = choice"
      >
        {{ choice }}
      </button>
    </div>
    <div class="pair">
      <label
        >信息来源<select v-model="item.origin">
          <option value="">请选择</option>
          <option v-for="v in origins" :key="v">{{ v }}</option>
        </select></label
      >
      <label v-if="['presence', 'staff', 'experience'].includes(item.kind)"
        >动物<select v-model="item.animal">
          <option v-for="v in seenAnimals" :key="v">{{ v }}</option>
        </select></label
      >
    </div>
    <div class="pair">
      <label v-if="place"
        >实际区域<select v-model="item.zone" @change="item.area = ''">
          <option value="">不确定或另填</option>
          <option v-for="z in zones" :key="z.zone_id" :value="z.zone_id">
            {{ z.display_name }}
          </option>
        </select></label
      >
      <label
        >具体位置<input v-model="item.area" maxlength="80" placeholder="室内堂食、露台、入口…"
      /></label>
    </div>
    <label
      >补充事实<input
        v-model="item.note"
        maxlength="800"
        :placeholder="
          ['sign', 'dispute', 'difference', 'operator', 'correction'].includes(item.kind)
            ? '请写原文或具体核实线索'
            : '可留空，避免记录他人身份'
        "
    /></label>
    <details :open="!!item.source">
      <summary>公开来源链接</summary>
      <input
        aria-label="来源网址"
        v-model.trim="item.source"
        maxlength="400"
        placeholder="https://"
      />
    </details>
    <label
      ><input type="checkbox" v-model="item.include" /> 包含在送审预览中
      {{ privateOnly(item) ? " · 仅供核查" : "" }}</label
    >
  </article>
</template>
