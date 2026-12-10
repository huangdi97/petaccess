<script setup lang="ts">
/** The facts a visitor checks before leaving: what kind of place, where, how much evidence. */
import { categoryLabel } from "../labels";
import type { PlaceBundle } from "../runtime";

const props = defineProps<{ bundle: PlaceBundle }>();
const emit = defineEmits<{ map: [] }>();
</script>

<template>
  <aside class="pa-place-side">
    <h2>场所信息</h2>
    <dl class="pa-pairs">
      <div>
        <dt>类型</dt>
        <dd>{{ categoryLabel(props.bundle.place.category) }}</dd>
      </div>
      <div>
        <dt>区域</dt>
        <dd>{{ props.bundle.place.administrative_area_name ?? "未收录" }}</dd>
      </div>
      <div>
        <dt>地址</dt>
        <dd>{{ props.bundle.place.address ?? "未收录" }}</dd>
      </div>
      <div>
        <dt>坐标</dt>
        <dd>{{ props.bundle.place.location ? "已有坐标" : "未收录，不上地图" }}</dd>
      </div>
      <div>
        <dt>规则 / 现场</dt>
        <dd>{{ props.bundle.rules.length }} 条 / {{ props.bundle.reality.length }} 条</dd>
      </div>
      <div>
        <dt>来源</dt>
        <dd>{{ props.bundle.sources.length }} 个</dd>
      </div>
    </dl>
    <button type="button" class="pa-secondary" @click="emit('map')">在地图页看同区场所</button>
  </aside>
</template>
