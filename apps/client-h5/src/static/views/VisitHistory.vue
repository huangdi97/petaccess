<script setup lang="ts">
/** 我的记录 — the prototype's step 3 (查看回执): local drafts, receipts and actions. */
import {
  labelOfKind,
  outcome,
  periods,
  type Receipt,
  type Visit,
} from "@petaccess/storage-adapters";
import { channel } from "../visits";

type Row = { v: Visit; key?: string; receipt?: Receipt; manual?: boolean; exported?: number };

defineProps<{
  visits: Row[];
  receiptSummary: {
    received: number;
    approved: number;
    hold: number;
    withdrawn: number;
    local: number;
  };
  title: (visit: Visit) => string;
}>();
const emit = defineEmits<{
  edit: [item: Visit, sent: boolean];
  manage: [item: Visit, action: string];
}>();
</script>

<template>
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
        @click="emit('edit', x, !!key || !!exported)"
      >
        编辑与补充
      </button>
      <template v-if="key && channel"
        ><button @click="emit('manage', x, 'status')">刷新回执</button
        ><button @click="emit('manage', x, 'withdraw')">撤回提交</button></template
      >
      <button v-if="exported && !key" @click="emit('manage', x, 'paste')">粘贴回执</button>
      <button @click="emit('manage', x, 'delete')">删除本机记录</button>
    </div>
    <small>编号 {{ x.id }}</small>
  </article>
</template>
