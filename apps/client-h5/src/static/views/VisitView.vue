<script setup lang="ts">
import { computed, ref } from "vue";
import { useRoute, useRouter } from "vue-router";
import PaIcon from "../../components/ui/PaIcon.vue";
import { state } from "../store";
import { periods, today, labelOfKind, privateOnly, outcome } from "@petaccess/storage-adapters";
import { manage, visits, channel } from "../visits";
import VisitItem from "../components/VisitItem.vue";
import EvidenceEditor from "../components/EvidenceEditor.vue";
import { useJournal } from "./useJournal";
const {
  history,
  preview,
  consent,
  allow,
  busy,
  message,
  photo,
  shown,
  title,
  month,
  reset,
  add,
  changePlace,
  start,
  edit,
  run,
  review,
  finish,
  city,
  v,
} = useJournal();
const route = useRoute();
const router = useRouter();
/** Prototype step 1/4: the ten record types, in the prototype's own wording. */
const intents = [
  { kind: "presence", label: "看到动物", hint: "描述看到的动物、所在区域和行为", icon: "eye" },
  {
    kind: "staff",
    label: "工作人员回应",
    hint: "只写亲耳听到或亲眼看到的处理",
    icon: "user",
  },
  { kind: "sign", label: "告示与规则变化", hint: "记录新告示、准入条件或变更", icon: "document" },
  {
    kind: "experience",
    label: "亲身经历",
    hint: "你自己被允许、被拒绝或需满足条件",
    icon: "check-circle",
  },
  { kind: "check", label: "核对原告示", hint: "对照现场告示与页面是否一致", icon: "check" },
  { kind: "difference", label: "与页面不一致", hint: "现场执行与页面写法有差异", icon: "flag" },
  { kind: "facility", label: "设施与通道", hint: "饮水点、专用电梯或通道", icon: "location" },
  { kind: "correction", label: "纠正场所信息", hint: "名称、地址或区域有误", icon: "building" },
  { kind: "new", label: "新增场所", hint: "这里还没收录", icon: "plus" },
  {
    kind: "dispute",
    label: "异议与隐私反馈",
    hint: "内容涉及我、位置错挂或请求复核",
    icon: "shield",
  },
] as const;
const chosen = ref<string>("");
const choosing = computed(
  () => !history.value && !preview.value && !route.query.kind && !route.query.lead,
);
function begin() {
  if (!chosen.value) return;
  void router.replace({ path: "/contribute", query: { kind: chosen.value } });
}
/** One line that answers "what happened to what I sent?" without opening each record. */
const receiptSummary = computed(() => {
  const counts = { received: 0, approved: 0, hold: 0, withdrawn: 0, local: 0 };
  for (const { key, receipt, exported } of visits.value) {
    if (receipt) {
      for (const item of receipt.items) {
        if (item.status === "received") counts.received++;
        if (item.status === "approved" || item.status === "published" || item.status === "merged")
          counts.approved++;
        if (item.status === "hold") counts.hold++;
        if (item.status === "withdrawn") counts.withdrawn++;
      }
    } else if (key || exported) counts.received++;
    else counts.local++;
  }
  return counts;
});
</script>
<template>
  <section class="pa-page journal">
    <ol class="pa-steps" aria-label="记录步骤">
      <li :class="{ active: !history && !preview }">1　填写记录</li>
      <li :class="{ active: preview }">2　确认送审</li>
      <li :class="{ active: history }">3　查看回执</li>
    </ol>
    <section v-if="choosing" class="pa-intro" aria-labelledby="contrib-title">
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
          @click="chosen = item.kind"
        >
          <span class="pa-intent-icon"><PaIcon :name="item.icon" :size="20" /></span>
          <span
            >{{ item.label }}<small>{{ item.hint }}</small></span
          >
        </button>
      </div>
      <div class="row">
        <button type="button" @click="history = true">我的记录 · {{ visits.length }}</button>
        <button type="button" class="main" :disabled="!chosen" @click="begin">下一步</button>
      </div>
    </section>
    <template v-else>
      <p v-if="!history && !preview && route.query.kind" class="pa-step-progress">2 / 4</p>
      <header>
        <h1>{{ history ? "我的记录" : preview ? "确认送审内容" : "记录一次到访" }}</h1>
        <p>
          {{ channel ? "已连接本机审核台 · 仅此电脑可见" : "离线模式 · 可保存或导出文件" }} ·
          无需定位
        </p>
        <small v-if="!history && !preview">
          仅存本机无需授权。送审前可查看
          <RouterLink to="/terms" target="_blank">用户协议</RouterLink>和<RouterLink
            to="/privacy"
            target="_blank"
            >隐私说明</RouterLink
          >。
        </small>
      </header>
      <div class="row">
        <button @click="start().then(() => (history = false))" :disabled="busy">新建记录</button
        ><button @click="history = true" :disabled="busy">我的记录 · {{ visits.length }}</button
        ><RouterLink to="/archive">旧版记录</RouterLink>
      </div>
      <p v-if="message" role="status" class="notice">{{ message }}</p>
      <template v-if="history">
        <p v-if="visits.length" class="pa-receipt-summary" role="status">
          共 {{ visits.length }} 条 · 待审核 {{ receiptSummary.received }} · 已采纳
          {{ receiptSummary.approved }} · 需补充 {{ receiptSummary.hold }} · 已撤回
          {{ receiptSummary.withdrawn }} · 仅存本机 {{ receiptSummary.local }}
        </p>
        <p v-if="!visits.length">保存后可以继续补充，也可以选择部分内容送审。</p>
        <article v-for="{ v: x, key, receipt, manual, exported } in visits" :key="x.id">
          <b>{{ title(x) }}</b>
          <p>
            {{ x.period === periods[6] ? x.date.slice(0, 7) : x.date }} · {{ x.period }} · 本机第
            {{ x.revision }} 版
          </p>
          <p v-for="f in x.facts" :key="f.id">
            {{ labelOfKind(f.kind) }} · {{ f.answer }} {{ f.area }} {{ f.note }}
            {{ f.include ? "" : "（私密）" }}
          </p>
          <strong v-if="receipt"
            >{{ manual ? "手动导入 · 未鉴真" : "收件回执" }} · 第 {{ receipt.revision }} 版</strong
          >
          <p v-else>
            {{ key ? "送达待确认，请刷新" : exported ? "已导出，未确认送达" : "仅存本机" }}
          </p>
          <p v-for="r in receipt?.items" :key="r.id">
            {{ labelOfKind(r.kind) }} · {{ outcome[r.status] }} {{ r.version }} · {{ r.reason }}
          </p>
          <div class="chips">
            <button
              v-if="!receipt?.items.some((i) => ['withdrawn', 'published'].includes(i.status))"
              @click="run(() => edit(x, !!key || !!exported))"
            >
              编辑与补充
            </button>
            <template v-if="key && channel"
              ><button @click="run(() => manage(x, 'status'))">刷新回执</button
              ><button @click="run(() => manage(x, 'withdraw'))">撤回提交</button></template
            >
            <button v-if="exported && !key" @click="run(() => manage(x, 'paste'))">粘贴回执</button>
            <button @click="run(() => manage(x, 'delete'))">删除本机记录</button>
          </div>
          <small>编号 {{ x.id }}</small>
        </article>
      </template>
      <fieldset v-else-if="!preview" :disabled="busy">
        <article>
          <label
            >场所 · {{ state.cities.find((c) => c.city_id === v.city)?.display_name }}
            <select v-model="v.place" @change="changePlace">
              <option value="">未收录 · 新增场所</option>
              <option v-for="p in city?.places" :key="p.place_id" :value="p.place_id">
                {{ p.display_name }}
              </option>
            </select></label
          >
          <template v-if="!v.place"
            ><input
              v-model="v.name"
              maxlength="130"
              aria-label="门店线索"
              placeholder="门店名、分店和大致地址"
            /><button v-if="!v.facts.some((f) => f.kind === 'new')" @click="add('new')">
              补充新场所线索
            </button></template
          >
          <div class="pair">
            <label
              >发生时间<input
                v-if="v.period === periods[6]"
                type="month"
                v-model="month"
                :max="today().slice(0, 7)" /><input
                v-else
                type="date"
                v-model="v.date"
                :max="today()"
            /></label>
            <label
              >时间精度<select v-model="v.period">
                <option v-for="p in periods" :key="p">{{ p }}</option>
              </select></label
            >
          </div>
        </article>
        <VisitItem
          v-for="(item, i) in v.facts"
          :key="item.id"
          v-model="v.facts[i]"
          :number="i + 1"
          :city="city"
          :place="v.place"
          @remove="v.facts.splice(i, 1)"
        />
        <button v-if="v.facts.length < 12" @click="add()">＋ 同次到访再记一项</button>
        <p>更换场所会清空本次分项。只写事实，勿记录住户、个人身份或服务犬使用者信息。</p>
        <div class="row">
          <button @click="finish(true)">仅存本机</button
          ><button class="main" @click="review">预览送审内容</button>
        </div>
      </fieldset>
      <fieldset v-else :disabled="busy">
        <article>
          <b>{{ title(v) }} · {{ v.period === periods[6] ? month : v.date }} · {{ v.period }}</b>
          <p v-for="i in shown" :key="i.id">
            {{ labelOfKind(i.kind) }} · {{ i.answer }} · {{ i.origin }} · {{ i.animal }} ·
            {{ city?.zones.find((z) => z.zone_id === i.zone)?.display_name || "区域未明" }}
            {{ i.area }} {{ i.note }} {{ i.source }} {{ i.target }}
            {{ privateOnly(i) ? "（仅供核查）" : "" }}
          </p>
          <p>
            共 {{ shown.length }} 项，另有
            {{ v.facts.length - shown.length }} 项仅留本机。修订会替换旧版全部分项，重新审核。
          </p>
          <EvidenceEditor v-if="channel" @change="photo = $event" />
          <label
            ><input type="checkbox" v-model="consent" /> 我已阅读<RouterLink
              to="/terms"
              target="_blank"
              >用户协议</RouterLink
            >和<RouterLink to="/privacy" target="_blank">隐私说明</RouterLink
            >，同意将以上内容交给维护者审核并保存至撤回。</label
          >
          <label
            ><input type="checkbox" v-model="allow" />
            允许人工核实后展示脱敏现场或设施摘要（可选）</label
          >
          <p>默认仅审核，照片不公开。请保管本机凭据，离线文件撤回需联系收件人。</p>
          <div class="row">
            <button @click="reset">返回修改</button
            ><button class="main" :disabled="!consent" @click="finish(false)">
              {{ channel ? "送到本机审核台" : "导出待转交文件" }}
            </button>
          </div>
        </article>
      </fieldset>
    </template>
  </section>
</template>
<style src="./journal.css"></style>
<style scoped>
.pa-receipt-summary {
  font-size: 14px;
  line-height: 1.6;
  color: var(--pa-color-text-muted);
  background: var(--pa-color-surface-muted);
  border-radius: 12px;
  padding: 10px 14px;
  margin: 8px 0 12px;
}
.pa-intro {
  max-width: 560px;
  margin: 8px auto;
}
.pa-step-progress {
  text-align: center;
  font-size: 14px;
  font-weight: 600;
  color: var(--pa-color-text-muted);
  margin: 0 0 8px;
}
.pa-intro h1 {
  font-size: 24px;
  line-height: 1.35;
  margin: 0 0 16px;
}
.pa-intent-list {
  display: grid;
  gap: 8px;
}
.pa-intent {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  text-align: left;
  font: inherit;
  font-size: 15px;
  font-weight: 600;
  color: var(--text);
  background: var(--pa-color-surface-muted);
  border: 1px solid transparent;
  border-radius: 12px;
  padding: 10px 14px;
  min-height: 56px;
  cursor: pointer;
}
.pa-intent small {
  display: block;
  font-size: 12px;
  font-weight: 400;
  color: var(--pa-color-text-muted);
  margin-top: 2px;
}
.pa-intent-icon {
  width: 34px;
  height: 34px;
  border-radius: 50%;
  background: var(--pa-color-bg-surface);
  border: 1px solid var(--pa-color-border-subtle);
  display: grid;
  place-items: center;
  flex: none;
  color: var(--accent);
}
.pa-intent:hover,
.pa-intent.selected {
  border-color: var(--accent);
  background: var(--pa-color-accent-weak);
}
.pa-intent:focus-visible {
  outline: 2px solid var(--pa-color-focus);
  outline-offset: 2px;
}
</style>
