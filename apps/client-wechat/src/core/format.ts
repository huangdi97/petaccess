/**
 * Chinese UI labels and small pure formatters shared by all pages.
 * Pages stay dumb: they call these instead of embedding domain knowledge.
 */
import { RULE_ACTIONS, type Condition, type RuleAction } from "@petaccess/domain-core";
import { CATEGORIES } from "@petaccess/static-data";

export interface OptionItem<T extends string = string> {
  value: T;
  label: string;
}

export const ACTION_LABELS: Record<RuleAction, string> = {
  enter: "进入",
  pass_through: "通行",
  stay: "停留",
  walk: "遛狗",
  off_leash: "不牵绳",
  ground_contact: "接触地面",
  ride_elevator: "乘电梯",
  ride_transport: "乘公共交通",
  use_facility: "使用设施",
  dine: "就餐",
  stay_overnight: "过夜",
};

export const ACTION_LIST: OptionItem<RuleAction>[] = RULE_ACTIONS.map((value) => ({
  value,
  label: ACTION_LABELS[value],
}));

export const EFFECT_LABELS: Record<string, string> = {
  allowed: "允许",
  prohibited: "禁止",
  conditional: "有条件允许",
  unknown: "未知（未覆盖）",
};

export const STATUS_LABELS: Record<string, string> = {
  MATCH: "明确允许",
  CONDITIONAL: "有条件允许",
  RESTRICTED: "明确禁止",
  UNKNOWN: "规则未覆盖",
  CONFLICT: "已发布规则冲突",
};

export const CATEGORY_LABELS: Record<string, string> = {
  restaurant: "餐饮",
  mall: "商场",
  park: "公园",
  transit: "交通枢纽",
  culture: "文化场馆",
  grocery: "商超",
  hotel: "住宿",
  other: "其他",
};

export const CATEGORY_LIST: OptionItem[] = CATEGORIES.map((value) => ({
  value,
  label: CATEGORY_LABELS[value] ?? value,
}));

export const LIFECYCLE_LABELS: Record<string, string> = {
  open: "开放中",
  closed: "已关闭",
  relocated: "已搬迁",
  renamed: "已更名",
  merged: "已合并",
};

export const SPECIES_LIST: OptionItem[] = [
  { value: "dog", label: "犬" },
  { value: "cat", label: "猫" },
  { value: "other", label: "其他动物" },
];

export const SERVICE_ROLE_LIST: OptionItem[] = [
  { value: "none", label: "非服务犬" },
  { value: "working", label: "服务犬（工作中）" },
  { value: "in_training", label: "服务犬（训练中）" },
  { value: "unknown", label: "服务犬（身份未知）" },
];

export const QUERY_ROLE_LIST: OptionItem[] = [
  { value: "browse_public_facts", label: "仅浏览公开事实" },
  { value: "with_animal", label: "携动物查询" },
  { value: "personal_coexistence_preference", label: "按个人共处偏好浏览" },
];
 
 export const ANIMAL_SCOPE_LABELS: Record<string, string> = {
   dog: "犬",
   cat: "猫",
   ordinary_pet: "普通宠物",
   service_dog: "服务犬",
   other: "其他动物",
 };
 
 export const FACT_TYPE_LIST: OptionItem[] = [
   { value: "seen_on_site", label: "现场见到动物" },
   { value: "signage", label: "现场标识" },
   { value: "staff_statement", label: "工作人员口径" },
   { value: "facility_change", label: "设施变化" },
   { value: "other", label: "其他观察" },
 ];
 
 export const CONTRIBUTION_KIND_LIST: OptionItem[] = [
   { value: "place_correction", label: "场所信息纠错" },
   { value: "rule_change", label: "规则修订建议" },
   { value: "new_rule", label: "补充新规则" },
   { value: "animal_observation", label: "动物观察记录" },
 ];
 
 export const CONDITION_LABELS: Record<string, string> = {
   leash_required: "牵引",
   muzzle_required: "嘴套",
   carrier_required: "航空箱/背包",
   stroller_required: "推车",
   no_ground: "不得落地",
   registration_required: "犬只登记",
   vaccination_required: "疫苗接种",
   reservation_required: "预约",
   advance_notice_required: "提前告知",
   designated_entrance: "指定入口",
   designated_elevator: "指定电梯",
   designated_route: "指定路线",
   max_weight_kg: "体重上限",
   min_weight_kg: "体重下限",
   max_shoulder_height_cm: "肩高上限",
   max_count: "数量上限",
   time_windows: "时段限制",
   date_windows: "日期限制",
 };
 
 export function conditionTypeLabel(type: string): string {
   return CONDITION_LABELS[type] ?? type;
 }
 
 interface WindowPayload {
   days?: number[] | null;
   start?: string | null;
   end?: string | null;
 }
 
 /** Human sentence for one structured condition; free text never drives this. */
 export function formatCondition(cond: Condition): string {
   const type = cond.condition_type;
   const label = conditionTypeLabel(type);
   if (type === "time_windows" || type === "date_windows") {
     const raw = cond.value_json;
     const windows: WindowPayload[] = Array.isArray(raw) ? (raw as WindowPayload[]) : raw ? [raw as WindowPayload] : [];
     const parts = windows
       .map((window) => {
         if (!window || !window.start || !window.end) return null;
         const days = Array.isArray(window.days) && window.days.length === 7 ? "" : "（指定日）";
         return `${window.start}–${window.end}${days}`;
       })
       .filter((part): part is string => part != null);
     return `${label}：${parts.length > 0 ? parts.join("、") : "见规则原文"}`;
   }
   if (cond.value_numeric != null) {
     const sign = type.startsWith("max") ? "≤" : type.startsWith("min") ? "≥" : "＝";
     const unit = type === "max_count" ? " 只" : type.includes("weight") ? " kg" : type.includes("height") ? " cm" : "";
     return `${label} ${sign} ${cond.value_numeric}${unit}`;
   }
   if (cond.value_flag === true) return `需${label}`;
   if (cond.value_flag === false) return `无需${label}`;
   if (cond.value_text) return `${label}：${cond.value_text}`;
   return label;
 }
 
 export function actionLabel(action: string): string {
   return ACTION_LABELS[action as RuleAction] ?? action;
 }
 
 export function effectLabel(effect: string): string {
   return EFFECT_LABELS[effect] ?? effect;
 }
 
 export function effectClass(effect: string): string {
   if (effect === "allowed") return "chip-ok";
   if (effect === "prohibited") return "chip-no";
   if (effect === "conditional") return "chip-cond";
   return "chip-unknown";
 }
 
 export function statusLabel(status: string): string {
   return STATUS_LABELS[status] ?? status;
 }
 
 export function categoryLabel(category: string): string {
   return CATEGORY_LABELS[category] ?? category;
 }
 
 export function lifecycleLabel(status: string): string {
   return LIFECYCLE_LABELS[status] ?? status;
 }
 
 export function speciesLabel(species: string): string {
   return SPECIES_LIST.find((item) => item.value === species)?.label ?? species;
 }
 
 export function serviceRoleLabel(role: string): string {
   return SERVICE_ROLE_LIST.find((item) => item.value === role)?.label ?? role;
 }
 
 export function queryRoleLabel(role: string): string {
   return QUERY_ROLE_LIST.find((item) => item.value === role)?.label ?? role;
 }
 
 export function factTypeLabel(type: string): string {
   return FACT_TYPE_LIST.find((item) => item.value === type)?.label ?? type;
 }
 
 export function contributionKindLabel(kind: string): string {
   return CONTRIBUTION_KIND_LIST.find((item) => item.value === kind)?.label ?? kind;
 }
 
 export function animalScopeLabel(scope: string): string {
   return ANIMAL_SCOPE_LABELS[scope] ?? scope;
 }
 
 export function optionIndex(list: OptionItem[], value: string | null | undefined): number {
   const index = list.findIndex((item) => item.value === value);
   return index === -1 ? 0 : index;
 }
 
 export function searchReasonText(reason: string | null, _searchText: string): string {
   if (reason === "no_match") return "没有匹配的场所，换个关键词或清除筛选试试。";
   if (reason === "city_not_loaded") return "当前城市数据未随小程序内置。";
   return "";
 }
 
 /** "2026-11-02T00:00:00" -> "2026-11-02"; anything else passes through. */
 export function formatDate(value: string | null | undefined): string {
   if (!value) return "";
   return value.length >= 10 ? value.slice(0, 10) : value;
 }
 
 export function formatDateTime(value: string | null | undefined): string {
   if (!value) return "";
   return value.length >= 16 ? value.slice(0, 16).replace("T", " ") : value;
 }
 
 /** Generic id for personal records — no PII inside, just uniqueness. */
 export function randomId(): string {
   const uuid = (globalThis as { crypto?: { randomUUID?: () => string } }).crypto?.randomUUID?.();
   if (uuid) return uuid;
   return "pa-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 10);
 }

