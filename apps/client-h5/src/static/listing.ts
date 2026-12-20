import { evaluate, type QueryContext, type ResultStatus, type Rule } from "@petaccess/domain-core";
import type { CityDataset } from "@petaccess/static-data";

export const statuses = {
  MATCH: { label: "允许进入", icon: "check", tone: "allowed" },
  CONDITIONAL: { label: "有条件进入", icon: "sliders", tone: "conditional" },
  RESTRICTED: { label: "限制进入", icon: "close", tone: "restricted" },
  CONFLICT: { label: "规则冲突", icon: "warning", tone: "conflict" },
  UNKNOWN: { label: "资料不足", icon: "info", tone: "unknown" },
} as const;

export type AreaAnswer = { name: string; id: string | null; status: ResultStatus };
export type Listing = {
  sections: AreaAnswer[];
  primary: AreaAnswer | null;
  mixed: boolean;
  observed: number;
};

// Evaluate each actual scope. Never promote one indoor rule to the whole venue.
// Observation counts are metadata only and cannot change the rule status.
export function assessAreas(
  ctx: QueryContext,
  rules: Rule[],
  zones: CityDataset["zones"],
): AreaAnswer[] {
  const areas = [
    { name: "场所通用", id: null },
    ...zones.map((z) => ({ name: z.display_name, id: z.zone_id })),
  ];
  const answers = areas.map((area) => ({
    ...area,
    status: evaluate({ ...ctx, zone_id: area.id }, rules).status,
  }));
  return answers.length > 1 && answers[0].status === "UNKNOWN" ? answers.slice(1) : answers;
}
export function summarizeAreas(
  sections: AreaAnswer[],
  preferred: ResultStatus | "all",
  observed: number,
): Listing {
  const mixed = new Set(sections.map((s) => s.status)).size > 1;
  const selected = sections.find((s) => s.status === preferred);
  const primary =
    selected ??
    sections.find((s) => s.status === "CONFLICT") ??
    sections.find((s) => s.status !== "UNKNOWN") ??
    sections[0] ??
    null;
  return { sections, primary, mixed, observed };
}
