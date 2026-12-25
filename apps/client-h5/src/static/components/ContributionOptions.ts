import type { IconName } from "@petaccess/design-tokens";
import type { ContributionDraft } from "@petaccess/storage-adapters";

export const kinds = [
  {
    kind: "new_rule",
    fact: "observed_rule_change",
    icon: "document",
    title: "补充规则告示",
    prototypeTitle: "看到新的规则",
    hint: "记录新告示、准入条件或变更",
    example: "例如，东门告示写明，普通犬需装入推车才能进入商场。",
  },
  {
    kind: "animal_observation",
    fact: "observed_animal_present",
    icon: "eye",
    title: "记录现场情况",
    prototypeTitle: "在现场看到动物",
    hint: "描述看到的动物、所在区域和行为",
    example: "例如，一只牵绳的犬经过一楼走廊，停在餐厅门口。",
  },
  {
    kind: "staff_response",
    fact: "observed_staff_response",
    icon: "user",
    title: "记录工作人员回应",
    prototypeTitle: "工作人员进行了处理",
    hint: "只写亲耳听到或亲眼看到的处理",
    example: "例如，工作人员请顾客把犬放进推车后再进入电梯。",
  },
  {
    kind: "facility",
    fact: "observed_facility",
    icon: "location",
    title: "补充设施信息",
    prototypeTitle: "发现相关设施",
    hint: "饮水点、专用电梯或通道等",
    example: "例如，北侧入口右边设有宠物饮水点，旁边有使用说明。",
  },
  {
    kind: "place_correction",
    fact: "place_correction",
    icon: "flag",
    title: "纠正场所信息",
    prototypeTitle: "场所信息有疑问",
    hint: "指出名称、地址或区域的错误",
    example: "例如，现场导览牌将这家店标在二楼，页面却显示一楼。",
  },
] as const satisfies readonly {
  kind: ContributionDraft["kind"];
  icon: IconName;
  fact: string;
  title: string;
  prototypeTitle: string;
  hint: string;
  example: string;
}[];

export const draftLabels: Record<ContributionDraft["kind"], string> = {
  new_place: "新增场所",
  place_correction: "场所纠错",
  new_rule: "规则告示",
  rule_change: "规则变化",
  animal_observation: "现场观察",
  staff_response: "工作人员回应",
  facility: "设施信息",
  evidence: "补充证据",
};

export const stateLabels: Record<ContributionDraft["state"], string> = {
  DRAFT: "草稿",
  SAVED_LOCAL: "已存本机",
  EXPORTED: "已导出",
  DELIVERED: "已送达",
  PENDING_REVIEW: "待审核",
  APPROVED: "已通过",
  PUBLISHED: "已发布",
  REJECTED: "未通过",
};

export function todayLocal(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
}

export function validSource(raw: string): boolean {
  if (!raw.trim()) return true;
  try {
    const url = new URL(raw);
    return ["https:", "http:"].includes(url.protocol) && !url.username && !url.password;
  } catch {
    return false;
  }
}
