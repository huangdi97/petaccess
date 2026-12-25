<script setup lang="ts">
import PaIcon from "../../components/ui/PaIcon.vue";
import { formatTimestamp } from "../labels";
import type { PlaceBundle } from "../runtime";

defineProps<{ bundle: PlaceBundle; city: string }>();
const emit = defineEmits<{
  map: [];
  section: [value: string];
  contribute: [kind?: string];
  claim: [];
}>();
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
    <section v-if="bundle.zones.length" class="pa-side-zones">
      <h2><PaIcon name="list" size="sm" /> 关键空间</h2>
      <ul>
        <li v-for="zone in bundle.zones" :key="zone.zone_id">
          <button type="button" @click="emit('section', 'spaces')">
            <span>{{ zone.display_name }}</span>
            <PaIcon name="arrow-right" size="sm" />
          </button>
        </li>
      </ul>
      <p class="pa-side-note">分区各有独立规则，需在「空间」中按区域查看。</p>
    </section>
    <section class="pa-side-contribute">
      <h2>参与共建</h2>
      <p class="pa-side-note">你刚刚在这里看到了什么？</p>
      <button type="button" class="pa-secondary" @click="emit('contribute')">我要贡献</button>
      <button type="button" class="pa-secondary" @click="emit('contribute', 'correction')">
        纠正场所信息
      </button>
      <button type="button" class="pa-secondary" @click="emit('claim')">管理方认领与声明</button>
    </section>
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
.pa-side-zones {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--pa-color-border-subtle);
}
.pa-side-zones h2 {
  margin-bottom: 10px;
}
.pa-side-zones ul {
  list-style: none;
  margin: 0;
  padding: 0;
}
.pa-side-zones li + li {
  border-top: 1px solid var(--pa-color-border-subtle);
}
.pa-side-zones li button {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 8px 2px;
  border: 0;
  background: none;
  color: var(--pa-color-accent);
  font: inherit;
  font-size: 14px;
  text-align: left;
  cursor: pointer;
}
.pa-side-zones li button:hover {
  text-decoration: underline;
}
.pa-side-note {
  margin: 10px 0 0;
  font-size: 14px;
  line-height: 1.5;
  color: var(--pa-color-text-muted);
}
.pa-side-contribute {
  margin-top: 20px;
  padding-top: 16px;
  border-top: 1px solid var(--pa-color-border-subtle);
  display: grid;
  gap: 8px;
}
.pa-side-contribute h2 {
  margin: 0;
}
.pa-side-contribute .pa-secondary {
  width: 100%;
}
</style>
