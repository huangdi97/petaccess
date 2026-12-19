import { computed, ref } from "vue";
import {
  draftFor,
  readReceipt,
  packageVisit,
  type Receipt,
  type Visit,
} from "@petaccess/storage-adapters";
import { state, getRuntime, deleteDraft, downloadText } from "./store";
export type Photo = { data: string; hash: string };
export type News = {
  day: string;
  period: string;
  summary: string;
  source: string;
  version: string;
  kind: string;
  published: string;
};
declare global {
  interface Window {
    petIntake?: {
      request: (body: unknown, key: string) => Promise<Receipt>;
      news: (place: string) => Promise<News[]>;
    };
  }
}
export const channel = window.petIntake;
const prefix = "pa.visit.";
const tick = ref(0);
type Meta = { key?: string; receipt?: Receipt; exported?: number; manual?: boolean };
function meta(id: string): Meta {
  return JSON.parse(localStorage.getItem(prefix + id) || "{}");
}
function mark(id: string, m: Meta) {
  localStorage.setItem(prefix + id, JSON.stringify(m));
  tick.value++;
}
export const visits = computed(() => {
  void tick.value;
  return state.drafts.flatMap((d) => (d.visit ? [{ v: d.visit, ...meta(d.id) }] : [])).reverse();
});
export async function save(v: Visit) {
  await getRuntime().personal.saveDraft(draftFor(v));
  state.drafts = await getRuntime().personal.listDrafts();
}
export async function send(v: Visit, allow: boolean, picture: Photo | null, offline: boolean) {
  const packet = packageVisit(v, allow);
  await save(v);
  const m = meta(v.id);
  if (offline) {
    downloadText("visit-" + v.id + "-v" + v.revision + ".json", JSON.stringify(packet, null, 2));
    mark(v.id, { ...m, exported: v.revision });
    return;
  }
  if (!channel) throw Error("收件端未连接");
  const key =
    m.key ||
    Array.from(crypto.getRandomValues(new Uint8Array(32)), (n) =>
      n.toString(16).padStart(2, "0"),
    ).join("");
  mark(v.id, { ...m, key });
  const receipt = await channel.request({ action: "receive", packet, picture }, key);
  mark(v.id, { key, receipt });
}
export async function manage(v: Visit, action: string) {
  const m = meta(v.id);
  if (action === "delete") {
    if (m.key && !m.receipt?.items.every((i) => i.status === "withdrawn"))
      throw Error("请先撤回已送达的内容，避免丢失回执凭据");
    if (!confirm("确认删除这份本机记录？此前导出的文件需另行处理。")) return;
    await deleteDraft(v.id);
    localStorage.removeItem(prefix + v.id);
    return;
  }
  if (action === "paste") {
    const raw = prompt("粘贴维护者发来的回执 JSON，本机仅校验编号和版本");
    if (raw) mark(v.id, { ...m, receipt: readReceipt(raw, v), manual: true });
    return;
  }
  if (action === "withdraw" && !confirm("撤回整次提交并停止展示其全部摘要？本机草稿仍保留。"))
    return;
  if (!channel || !m.key) throw Error("需要原收件端和本机凭据");
  const receipt = await channel.request({ action, id: v.id }, m.key);
  mark(v.id, { ...m, receipt });
}
export function clearVisits() {
  Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix) || k.startsWith("pa.watch."))
    .forEach((k) => localStorage.removeItem(k));
  tick.value++;
}
