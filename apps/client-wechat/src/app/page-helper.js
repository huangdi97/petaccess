/** Shared page helpers: wording only — never a verdict. */
const CONDITION_LABELS = {
  leash_required: "需牵引绳",
  muzzle_required: "需嘴套",
  carrier_required: "需宠物包",
  stroller_required: "需推车",
  no_ground: "不可落地",
  registration_required: "需犬证",
  vaccination_required: "需免疫证明",
  reservation_required: "需预约",
  designated_entrance: "指定入口",
  designated_elevator: "指定电梯",
  max_weight_kg: "体重上限",
  min_weight_kg: "体重下限",
  max_shoulder_height_cm: "肩高上限",
  max_count: "数量限制",
  time_windows: "时段限制",
  date_windows: "日期限制",
};

const EFFECT_LABELS = {
  allowed: "允许",
  prohibited: "禁止",
  conditional: "有条件允许",
  unknown: "信息不足",
};
const SCOPE_LABELS = {
  dog: "犬",
  cat: "猫",
  ordinary_pet: "普通宠物",
  service_dog: "服务犬",
  other: "其他动物",
};
const ACTION_LABELS = {
  enter: "进入",
  pass_through: "穿行",
  stay: "停留",
  walk: "散步",
  dine: "就餐",
  ground_contact: "落地活动",
};

function conditionLabel(type) {
  return CONDITION_LABELS[type] || type;
}
function effectLabel(effect) {
  return EFFECT_LABELS[effect] || effect;
}
function scopeLabel(scope) {
  return SCOPE_LABELS[scope] || scope;
}
function actionLabel(action) {
  return ACTION_LABELS[action] || action;
}

const CATEGORY_LABELS = {
  park: "公园",
  plaza: "广场",
  mall: "商场",
  restaurant: "餐厅",
  cafe: "咖啡馆",
  transit: "交通枢纽",
  culture: "公共文化空间",
  sports: "运动场所",
  community: "社区空间",
  other: "其他",
};
const FRESHNESS_LABELS = {
  recent: "近期",
  fresh: "近期",
  aging: "渐旧",
  stale: "过时",
  unknown: "时效未记录",
};
const RULE_LAYER_LABELS = {
  LEGAL: "法律法规",
  OPERATOR: "运营方规定",
  HOUSE: "场所规定",
  GUIDANCE: "指引",
  national_law: "国家法律",
  municipal_regulation: "地方规定",
  venue_policy: "场所规定",
  platform_curated: "平台整理",
  user_observation: "用户观察",
};
const LIFECYCLE_LABELS = {
  development_fixture: "虚构测试数据",
  published: "已发布",
  draft: "草稿",
  retired: "已撤回",
};

function categoryLabel(value) {
  return value ? CATEGORY_LABELS[value] || value : "类别未填";
}
function freshnessLabel(value) {
  return value ? FRESHNESS_LABELS[value] || value : "时效未记录";
}
function ruleLayerLabel(value) {
  return value ? RULE_LAYER_LABELS[value] || value : "层级未记录";
}
function lifecycleLabel(value) {
  return value ? LIFECYCLE_LABELS[value] || value : "状态未记录";
}

function shortTime(value) {
  return value ? String(value).replace("T", " ").slice(0, 16) : "未记录";
}

module.exports = {
  conditionLabel,
  effectLabel,
  scopeLabel,
  actionLabel,
  categoryLabel,
  freshnessLabel,
  ruleLayerLabel,
  lifecycleLabel,
  shortTime,
};
