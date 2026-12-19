import type { ContributionDraft } from "./index.ts";

export const visitKinds = [
  { key: "check", label: "核对原告示", choices: ["仍然一致", "内容变了", "没找到告示", "看不清"] },
  { key: "presence", label: "看到动物", choices: ["经过", "进入", "停留", "不确定"] },
  {
    key: "staff",
    label: "工作人员回应",
    choices: ["明确允许", "明确拒绝", "要求调整", "请离", "未观察到互动", "不清楚"],
  },
  {
    key: "sign",
    label: "新告示或规则变化",
    choices: ["新告示", "规定有变", "疑似撤下", "临时活动"],
  },
  {
    key: "experience",
    label: "我本人的经历",
    choices: ["获准进入", "被拒绝", "有条件进入", "服务犬通行困难"],
  },
  {
    key: "difference",
    label: "与页面不一致",
    choices: ["适用区域不同", "执行有差异", "告示不同", "时间不同"],
  },
  {
    key: "facility",
    label: "设施与通道",
    choices: ["独立入口", "共用通道", "隔断", "饮水点", "推车", "专用电梯", "设施故障"],
  },
  {
    key: "correction",
    label: "纠正场所信息",
    choices: ["门店名称", "地址或楼层", "已迁址", "歇业", "重复地点"],
  },
  { key: "new", label: "这里还没收录", choices: ["餐厅", "商场", "公园", "其他场所"] },
  {
    key: "dispute",
    label: "异议与隐私反馈",
    choices: ["内容涉及我", "位置错挂", "资料有误", "图片权利", "请求复核"],
  },
  {
    key: "operator",
    label: "管理方认领与声明",
    choices: ["申请认领", "更新声明", "临时调整", "回应现场记录"],
  },
];
export const periods = ["时段不确定", "早间", "午间", "下午", "晚间", "夜间", "只记得月份"];
export const seenAnimals = ["身份不确定", "犬（身份未核）", "猫", "其他动物"];
export const origins = ["亲眼看到", "亲耳听到", "本人经历", "现场告示", "公开公告", "他人转述"];
export type VisitFact = {
  id: string;
  kind: string;
  answer: string;
  zone: string;
  area: string;
  animal: string;
  origin: string;
  target: string;
  note: string;
  source: string;
  include: boolean;
};
export type Visit = {
  id: string;
  revision: number;
  city: string;
  place: string;
  name: string;
  date: string;
  period: string;
  facts: VisitFact[];
  created: string;
  dataset: string;
};
export function fact(id: string, key = "presence"): VisitFact {
  return {
    id,
    kind: key,
    answer: "",
    zone: "",
    area: "",
    animal: seenAnimals[0],
    origin: "",
    target: "",
    note: "",
    source: "",
    include: true,
  };
}
export function labelOfKind(key: string) {
  return key === "photo" ? "审核附件" : (visitKinds.find((k) => k.key === key)?.label ?? "待核对");
}
export function today() {
  const t = new Date();
  return new Date(t.getTime() - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}
export function newVisit(id: string, city: string, dataset: string): Visit {
  return {
    id,
    city,
    dataset,
    revision: 1,
    place: "",
    name: "",
    date: today(),
    period: periods[0],
    facts: [],
    created: new Date().toISOString(),
  };
}
export function privateOnly(item: VisitFact) {
  return (
    ["dispute", "operator", "new", "correction", "difference", "check"].includes(item.kind) ||
    item.answer === "服务犬通行困难" ||
    item.origin === "他人转述"
  );
}
export function issue(v: Visit, send = false) {
  if (!v.city || (!v.place && !v.name.trim())) return "请选择门店或填写新地点和地址线索";
  if (
    !v.date ||
    !/^\d{4}-\d\d-\d\d$/.test(v.date) ||
    isNaN(Date.parse(v.date)) ||
    new Date(v.date).toISOString().slice(0, 10) !== v.date ||
    v.date > today()
  )
    return "请核对发生日期";
  const items = v.facts.filter((f) => !send || f.include);
  if (items.length > 12) return "每次最多 12 项";
  if (!items.length) return "至少选择一条记录";
  if (!v.place && !items.some((f) => f.kind === "new")) return "请保留新增场所线索";
  for (const f of items) {
    const def = visitKinds.find((k) => k.key === f.kind);
    if (!def?.choices.includes(f.answer)) return "请选择「" + labelOfKind(f.kind) + "」的具体情况";
    if (!origins.includes(f.origin)) return "请选择信息来源";
    if (
      ["sign", "correction", "difference", "dispute", "operator"].includes(f.kind) &&
      !f.note.trim()
    )
      return "请补充原文、具体差异或核实线索";
    if (f.kind === "new" && v.place) return "请先将场所改为未收录";
    if (f.kind === "check" && !f.target) return "请指定核对的原规则";
    if (f.source && !/^https:\/\/[\w.-]+(?:\/[^\s]*)?$/i.test(f.source))
      return "请填写公开 HTTPS 网页地址";
    if (
      send &&
      /(?:1[3-9]\d{9}|[\w.+-]+@[\w.-]+\.\w+|\d{17}[\dX]|\d+栋\d+室)/i.test(
        v.name + f.note + f.area + f.source,
      )
    )
      return "请移除可识别的个人信息";
  }
  return "";
}
export function draftFor(v: Visit): ContributionDraft {
  return {
    id: v.id,
    kind: v.place ? "animal_observation" : "new_place",
    place_id: v.place || "pending-" + v.id,
    city_id: v.city,
    observed_at: v.date,
    source_url: null,
    fields: { revision: v.revision },
    visit: JSON.parse(JSON.stringify(v)),
    state: "SAVED_LOCAL",
    created_at: v.created,
    exported_at: null,
  };
}
export function packageVisit(v: Visit, publicSummary: boolean) {
  const error = issue(v, true);
  if (error) throw Error(error);
  const items = v.facts
    .filter((f) => f.include)
    .map((f) => ({
      id: f.id,
      kind: f.kind,
      zone_id: f.zone || null,
      area: f.area.trim(),
      answer: f.answer,
      origin: f.origin,
      animal: f.animal,
      target: f.target,
      summary: f.note.trim(),
      source_url: f.source.trim(),
      allow_summary: publicSummary && !privateOnly(f),
    }));
  return {
    schema: "petaccess-visit/2",
    submission_id: v.id,
    revision: v.revision,
    dataset: v.dataset,
    terms: {
      version: "2026-12-15",
      accepted_at: new Date().toISOString(),
      public_summary: publicSummary,
    },
    contribution: {
      place_id: v.place || null,
      place_hint: v.place ? "" : v.name.trim(),
      city_id: v.city,
      observed_at: v.period === periods[6] ? v.date.slice(0, 7) : v.date,
      period: v.period,
      items,
    },
  };
}
export const outcome: Record<string, string> = {
  received: "已收到",
  hold: "待补充",
  approved: "已采纳 · 待发布",
  published: "已发布",
  rejected: "未采纳",
  merged: "已合并",
  resolved: "已处理",
  withdrawn: "已撤回",
};
export type Receipt = {
  id: string;
  revision: number;
  updated: string;
  items: { id: string; kind: string; status: string; reason: string; version?: string }[];
};
export function readReceipt(text: string, v: Visit): Receipt {
  const r = JSON.parse(text);
  if (
    r?.id !== v.id ||
    r.revision !== v.revision ||
    typeof r.updated !== "string" ||
    !Array.isArray(r.items) ||
    r.items.length !== v.facts.filter((f) => f.include).length ||
    new Set(r.items.map((i: { id: string }) => i.id)).size !== r.items.length ||
    !r.items.every(
      (i: Receipt["items"][number]) =>
        v.facts.some((f) => f.id === i.id && f.kind === i.kind && f.include) &&
        Object.prototype.hasOwnProperty.call(outcome, i.status) &&
        typeof i.reason === "string",
    )
  )
    throw Error("回执与此版本不匹配");
  return r;
}
