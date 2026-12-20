<script setup lang="ts">
import PaIcon from "../../components/ui/PaIcon.vue";
import { formatTimestamp } from "../labels";
import type { PlaceBundle } from "../runtime";

defineProps<{ bundle: PlaceBundle; city: string }>();
const emit = defineEmits<{ map: [] }>();
const lifecycle: Record<string, string> = {
  open: "开放",
  closed: "已关闭",
  temporarily_closed: "临时关闭",
  unknown: "未记录",
};
</script>

<template>
  <aside class="pa-place-side">
    <h2><PaIcon name="location" size="sm" /> 场所信息</h2>
    <dl class="pa-pairs">
      <div>
        <dt>城市</dt>
        <dd>{{ city }}</dd>
      </div>
      <div>
        <dt>地址</dt>
        <dd>{{ bundle.place.address ?? "未收录" }}</dd>
      </div>
      <div>
        <dt>营业时间</dt>
        <dd>{{ bundle.place.opening_hours ?? "未收录" }}</dd>
      </div>
      <div v-if="bundle.place.aliases.length">
        <dt>别名</dt>
        <dd>{{ bundle.place.aliases.join(" · ") }}</dd>
      </div>
      <div>
        <dt>状态</dt>
        <dd>{{ lifecycle[bundle.place.lifecycle_status] ?? "待确认" }}</dd>
      </div>
      <div>
        <dt>坐标</dt>
        <dd>{{ bundle.place.location ? "已收录" : "未收录" }}</dd>
      </div>
      <div>
        <dt>规则</dt>
        <dd>{{ bundle.rules.length }} 条 · 现场 {{ bundle.reality.length }} 条</dd>
      </div>
      <div>
        <dt>来源</dt>
        <dd>{{ bundle.sources.length }} 个</dd>
      </div>
      <div>
        <dt>资料更新</dt>
        <dd>{{ formatTimestamp(bundle.place.updated_at).slice(0, 10) }}</dd>
      </div>
    </dl>
    <button type="button" class="pa-secondary" @click="emit('map')">在地图上查看</button>
  </aside>
</template>

<style scoped>
.pa-place-side h2 {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 18px;
}
.pa-pairs > div {
  display: grid;
  grid-template-columns: 4.4em 1fr;
  padding: 6px 0;
  font-size: 14px;
  line-height: 1.55;
}
.pa-pairs dt {
  color: var(--pa-color-text-muted);
}
.pa-pairs dd {
  margin: 0;
}
.pa-place-side button {
  min-height: 44px;
}
</style>
