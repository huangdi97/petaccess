/**
 * Wording for static-mode surfaces. A label is not a conclusion: the conclusion
 * comes from the domain core, this file only names it in Chinese.
 */
export const CONDITION_LABELS: Record<string, string> = {
  leash_required: "需牵引绳",
  muzzle_required: "需嘴套",
  carrier_required: "需宠物包",
  stroller_required: "需推车",
  no_ground: "不可落地",
  registration_required: "需犬证",
  vaccination_required: "需免疫证明",
  reservation_required: "需预约",
  advance_notice_required: "需提前告知",
  designated_entrance: "指定入口",
  designated_elevator: "指定电梯",
  designated_route: "指定路线",
  max_weight_kg: "体重上限",
  min_weight_kg: "体重下限",
  max_shoulder_height_cm: "肩高上限",
  max_count: "数量限制",
  time_windows: "时段限制",
  date_windows: "日期限制",
  season: "季节限制",
  fee: "收费",
  room_restriction: "房型限制",
  other_structured_note: "其他条件",
};

export const EFFECT_LABELS: Record<string, string> = {
  allowed: "允许进入",
  prohibited: "限制进入",
  conditional: "有条件进入",
  unknown: "资料不足",
};

export const ACTION_LABELS: Record<string, string> = {
  enter: "进入",
  pass_through: "穿行",
  stay: "停留",
  walk: "散步",
  off_leash: "解开牵引",
  ground_contact: "落地活动",
  ride_elevator: "乘电梯",
  ride_transport: "乘公共交通",
  use_facility: "使用设施",
  dine: "就餐",
  stay_overnight: "过夜",
};

export const SCOPE_LABELS: Record<string, string> = {
  dog: "犬",
  cat: "猫",
  ordinary_pet: "普通宠物",
  service_dog: "服务犬",
  other: "其他动物",
};

export const CATEGORY_LABELS: Record<string, string> = {
  restaurant: "餐饮",
  mall: "商场",
  park: "公园",
  transit: "公共交通",
  culture: "公共文化空间",
  grocery: "超市",
  hotel: "酒店",
  other: "其他",
};

export const FRESHNESS_LABELS: Record<string, string> = {
  fresh: "近期",
  aging: "需要留意时效",
  stale: "已过时效",
};

export const SOURCE_TYPE_LABELS: Record<string, string> = {
  statute_or_regulation: "法规",
  government_service: "政府服务",
  official_operator_policy: "管理方发布",
  onsite_signage: "现场标识",
  certified_verifier: "认证核验方",
  ordinary_user: "普通用户贡献",
  external_web_reference: "外部网页",
  imported_dataset: "导入数据",
};

export const DIRECTNESS_LABELS: Record<string, string> = {
  direct: "直接依据",
  secondary: "间接依据",
  tertiary: "参考线索",
};

export const ROLE_LABELS: Record<string, string> = {
  browse_public_facts: "浏览公共事实",
  with_animal: "带动物查询",
  personal_coexistence_preference: "按我的共处偏好",
};

/** Why a search result appeared; a hit found by an old name must not look like a new place. */
export const MATCH_LABELS: Record<string, string> = {
  alias: "按别名或旧名匹配",
  brand: "按品牌或分店匹配",
  area: "按区域匹配",
  category: "按类别匹配",
  address: "按地址匹配",
  partial: "按名称片段匹配",
};

export function matchedOnLabel(value: string | null | undefined): string | null {
  return value ? (MATCH_LABELS[value] ?? null) : null;
}

export function conditionLabel(type: string): string {
  return CONDITION_LABELS[type] ?? type;
}

export function effectLabel(effect: string): string {
  return EFFECT_LABELS[effect] ?? effect;
}

export function actionLabel(action: string): string {
  return ACTION_LABELS[action] ?? action;
}

export function scopeLabel(scope: string): string {
  return SCOPE_LABELS[scope] ?? scope;
}

export function categoryLabel(category: string): string {
  return CATEGORY_LABELS[category] ?? category;
}

export function freshnessLabel(value: string): string {
  return FRESHNESS_LABELS[value] ?? value;
}

export function sourceTypeLabel(value: string | null | undefined): string {
  return value ? (SOURCE_TYPE_LABELS[value] ?? value) : "来源类型未记录";
}

export function directnessLabel(value: string | null | undefined): string {
  return value ? (DIRECTNESS_LABELS[value] ?? value) : "未标注直接性";
}

/** Day-precision display; time-of-day is kept when the data actually has it. */
export function formatTimestamp(value: string | null | undefined): string {
  if (!value) return "未记录";
  return value
    .replace("T", " ")
    .replace(/:00(\.000)?(Z)?$/, "")
    .replace(/Z$/, "");
}

/** Enum values are data; what a visitor reads is Chinese. */
export const SPECIES_LABELS: Record<string, string> = {
  dog: "犬",
  cat: "猫",
  other: "其他",
};

export const SERVICE_ROLE_LABELS: Record<string, string> = {
  none: "普通宠物",
  in_training: "服役犬（训练中）",
  working: "服役犬（工作中）",
  unknown: "不确定",
};

export const HANDLING_LABELS: Record<string, string> = {
  leash: "牵引绳",
  harness: "胸背带",
  carrier: "背包或推车",
  free: "无约束",
};

export const FRIENDLINESS_LABELS: Record<string, string> = {
  unknown: "未填",
  friendly: "友好",
  cautious: "需谨慎",
};

export function handlingLabel(value: string | null | undefined): string {
  if (!value) return "未填";
  return HANDLING_LABELS[value] ?? value;
}

export function friendlinessLabel(value: string | null | undefined): string {
  if (!value) return "未填";
  return FRIENDLINESS_LABELS[value] ?? value;
}

export const RULE_LAYER_LABELS: Record<string, string> = {
  national_law: "国家法律",
  municipal_regulation: "地方规定",
  venue_policy: "场所规定",
  platform_curated: "平台整理",
  user_observation: "用户观察",
};

export const MANDATORY_LEVEL_LABELS: Record<string, string> = {
  mandatory: "强制",
  advisory: "建议",
  recommended: "建议",
};

export function speciesLabel(value: string | null | undefined): string {
  if (!value) return "未填写";
  return SPECIES_LABELS[value] ?? value;
}

export function serviceRoleLabel(value: string | null | undefined): string {
  if (!value) return "未填写";
  return SERVICE_ROLE_LABELS[value] ?? value;
}

export function ruleLayerLabel(value: string | null | undefined): string {
  if (!value) return "未记录";
  return RULE_LAYER_LABELS[value] ?? value;
}

export function mandatoryLevelLabel(value: string | null | undefined): string {
  if (!value) return "未记录";
  return MANDATORY_LEVEL_LABELS[value] ?? value;
}

/** Observation types and draft states are data; the page prints Chinese. */
export const FACT_TYPE_LABELS: Record<string, string> = {
  presence_observed: "看到动物在场",
  access_denied: "被拒绝进入",
  access_allowed: "被允许进入",
  signage_seen: "看到标识",
  staff_statement: "工作人员说明",
  condition_enforced: "条件被检查",
  incident: "发生冲突",
  other: "其他",
};

export const DRAFT_KIND_LABELS: Record<string, string> = {
  animal_observation: "现场观察",
  rule_contribution: "规则补充",
  source_contribution: "来源补充",
  dispute: "异议",
  claim: "认领",
};

export const DRAFT_STATE_LABELS: Record<string, string> = {
  draft: "草稿",
  exported: "已导出",
  submitted: "已提交",
  pending: "待处理",
  rejected: "被拒绝",
};

const lookup = (map: Record<string, string>, value: string | null | undefined, fallback: string) =>
  value ? (map[value] ?? value) : fallback;

export function factTypeLabel(value: string | null | undefined): string {
  return lookup(FACT_TYPE_LABELS, value, "类型未填");
}

export function draftKindLabel(value: string | null | undefined): string {
  return lookup(DRAFT_KIND_LABELS, value, "类别未填");
}

export function draftStateLabel(value: string | null | undefined): string {
  return lookup(DRAFT_STATE_LABELS, value, "状态未记录");
}
