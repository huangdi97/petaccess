import { evaluate } from "./evaluator.ts";
import type { AnimalInput, Rule, RuleAction, ResultStatus } from "./types.ts";
const meaning: Record<ResultStatus, string> = {
  UNKNOWN: "待确认",
  MATCH: "允许",
  CONDITIONAL: "有条件",
  RESTRICTED: "明确禁止",
  CONFLICT: "规则冲突",
};
export function diningGuide(
  animal: AnimalInput | null,
  place: string,
  zones: { zone_id: string; display_name: string }[],
  rules: Rule[],
  date: string,
) {
  if (!animal) return [];
  const rows: { zone_id: string | null; display_name: string }[] = zones.length
    ? zones
    : [{ zone_id: null, display_name: "场所通用" }];
  return rows.map((z) => {
    const check = (action: RuleAction) =>
      evaluate(
        { place_id: place, animal, date_time: date, zone_id: z.zone_id, intended_action: action },
        rules,
      ).status;
    const enter = check("enter"),
      pass = check("pass_through"),
      stay = check("stay"),
      dine = check("dine");
    const obstacle = enter === "RESTRICTED" || pass === "RESTRICTED";
    return {
      id: z.zone_id || place,
      name: z.display_name,
      enter,
      pass,
      stay,
      dine,
      obstacle,
      description:
        "进入" +
        meaning[enter] +
        " · 通过" +
        meaning[pass] +
        " · 停留" +
        meaning[stay] +
        " · 随行用餐" +
        meaning[dine],
      caution: obstacle ? "若此处是必经区域，请先核实替代入口。" : "",
    };
  });
}
