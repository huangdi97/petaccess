<script setup lang="ts">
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
</script>
<template>
  <section class="pa-page journal">
    <header>
      <h1>{{ history ? "我的记录" : preview ? "确认送审内容" : "记录一次到访" }}</h1>
      <p>
        {{ channel ? "已连接本机审核台 · 仅此电脑可见" : "离线模式 · 可保存或导出文件" }} · 无需定位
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
            <option value="">未收录或待匹配</option>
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
  </section>
</template>
<style src="./journal.css"></style>
