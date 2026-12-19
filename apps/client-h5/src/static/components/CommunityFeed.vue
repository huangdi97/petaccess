<script setup lang="ts">
import { ref, watch } from "vue";
import { channel, type News } from "../visits";
import { labelOfKind, amap } from "@petaccess/storage-adapters";
import { state } from "../store";
import type { PlaceBundle } from "../runtime";
const props = defineProps<{ bundle: PlaceBundle }>();
const feed = ref<News[]>([]),
  watching = ref(false),
  changed = ref(false),
  error = ref(""),
  qr = ref(false);
const key = () => "pa.watch." + props.bundle.place.place_id;
const signature = () =>
  JSON.stringify([
    state.manifest?.dataset_version,
    props.bundle.rules.map((r) => [r.id, r.status, r.last_verified_at]),
    feed.value.map((f) => f.version),
  ]);
function follow(on: boolean) {
  if (on) localStorage.setItem(key(), signature());
  else localStorage.removeItem(key());
  watching.value = on;
  changed.value = false;
}
async function refresh() {
  const id = props.bundle.place.place_id;
  error.value = "";
  try {
    const rows = channel ? await channel.news(id) : [];
    if (id !== props.bundle.place.place_id) return;
    feed.value = rows;
    const saved = localStorage.getItem(key());
    watching.value = !!saved;
    changed.value = !!saved && saved !== signature();
  } catch {
    error.value = "本机社区摘要暂不可用";
    feed.value = [];
  }
}
watch(
  () => props.bundle.place.place_id,
  () => {
    qr.value = false;
    feed.value = [];
    void refresh();
  },
  { immediate: true },
);
</script>
<template>
  <div class="community">
    <p v-if="changed" role="status">
      上次关注后资料版本或摘要有更新。<button @click="follow(true)">标记已读</button>
    </p>
    <button @click="follow(!watching)">{{ watching ? "取消关注" : "关注更新" }}</button>
    <template v-if="channel"
      ><button @click="refresh">刷新本机摘要</button
      ><button @click="qr = !qr">场所二维码</button></template
    >
    <a
      v-if="bundle.place.city_id === 'shenzhen'"
      :href="amap.search('深圳', bundle.place.display_name)"
      target="_blank"
      rel="noreferrer"
      >用店名去高德搜索</a
    >
    <RouterLink
      :to="{ path: '/contribute', query: { kind: 'operator', place: bundle.place.place_id } }"
      >管理方声明</RouterLink
    >
    <p v-if="watching">再次打开时在本机比较资料，未开启系统推送。</p>
    <p v-if="qr && channel">
      <img
        width="160"
        height="160"
        :src="'/community/qr?place=' + bundle.place.place_id"
        alt="场所详情二维码"
      />默认指向本机预览，跨设备使用需配置公开地址。
    </p>
    <p role="status" v-if="error">{{ error }}</p>
    <article v-for="n in feed" :key="n.version">
      <strong>{{ n.summary }}</strong>
      <p>
        {{ n.day }} · {{ n.period }} · {{ labelOfKind(n.kind) }} · 本机审核摘要 {{ n.version }} ·
        {{ n.source }}
      </p>
      <RouterLink
        :to="{
          path: '/contribute',
          query: { kind: 'dispute', target: n.version, place: bundle.place.place_id },
        }"
        >反馈此摘要</RouterLink
      >
    </article>
  </div>
</template>
<style scoped>
.community {
  font-size: 14px;
  line-height: 1.6;
}
button,
a {
  display: inline-block;
  padding: 0;
  margin-right: 14px;
  line-height: 44px;
  border: 0;
  color: var(--pa-color-accent);
  background: none;
  cursor: pointer;
}
article {
  margin: 8px 0;
  padding: 12px;
  border-radius: 12px;
  background: var(--pa-color-accent-weak);
  overflow-wrap: anywhere;
}
img {
  display: block;
}
</style>
