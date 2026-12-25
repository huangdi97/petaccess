import type { IconName } from "@petaccess/design-tokens";
import type { ClientAccessAnswer } from "@petaccess/domain-core";
import { computed } from "vue";
import { actionLabel, conditionLabel, effectLabel, scopeLabel, speciesLabel } from "../labels";
import { evaluatePlace, type PlaceBundle } from "../runtime";
import { oldestVerification } from "../freshness";
import { activePet, queryAnimal, state } from "../store";

type Condition = NonNullable<PlaceBundle["rules"][number]["conditions"]>[number];
type Tone = ClientAccessAnswer["normative_result"]["effect"] | "neutral" | "conflict";
export const statusIcons: Record<Tone, IconName> = {
  allowed: "check-circle",
  prohibited: "x-circle",
  conditional: "warning",
  neutral: "document",
  unknown: "question-circle",
  conflict: "shield-alert",
};

const units: Record<string, string> = {
  min_weight_kg: " kg",
  max_weight_kg: " kg",
  max_shoulder_height_cm: " cm",
  max_count: " 只",
};

export function conditionText(item: Condition): string {
  const label = conditionLabel(item.condition_type);
  if (item.value_numeric != null)
    return label + " " + item.value_numeric + (units[item.condition_type] ?? "");
  if (item.value_text) return label + " " + item.value_text;
  return label;
}

const inputLabels: Record<string, string> = {
  weight_kg: "体重",
  shoulder_height_cm: "肩高",
  count: "数量",
  service_role: "服务身份",
};

export const animalTitle = computed(() => {
  if (!queryAnimal.value) return "全部动物";
  if (state.queryRole === "with_animal" && state.animalChoice === "profile" && activePet.value) {
    return activePet.value.name + " · " + speciesLabel(activePet.value.species);
  }
  if (queryAnimal.value.service_role === "working") return "服务犬";
  return queryAnimal.value.species === "dog" ? "普通犬" : speciesLabel(queryAnimal.value.species);
});

/** Read the evaluator's governing IDs, never infer access from an observation or a count. */
function describe(bundle: PlaceBundle, zoneId: string | null, answer: ClientAccessAnswer | null) {
  const result = answer?.normative_result;
  const matched = bundle.rules.filter((rule) =>
    result
      ? result.governing_rule_ids.includes(rule.id)
      : rule.action === state.action &&
        (rule.zone_id ?? null) === zoneId &&
        (rule.status ?? "current") === "current",
  );
  const tone: Tone = result?.status === "CONFLICT" ? "conflict" : (result?.effect ?? "neutral");
  const conditions = [
    ...new Set(matched.flatMap((rule) => (rule.conditions ?? []).map(conditionText))),
  ];
  const missing =
    answer?.condition_evaluation.missing_inputs.map((key) => inputLabels[key] ?? key) ?? [];
  const unmet =
    answer?.condition_evaluation.unmet
      .filter((item) => item.kind !== "obligation")
      .map((item) => conditionLabel(item.condition_type)) ?? [];
  const disputed = matched.some((rule) =>
    bundle.disputes.some((item) => item.subject_id === rule.id && item.status === "open"),
  );
  const labels = matched.map(
    (rule) => scopeLabel(rule.animal_scope) + " " + effectLabel(rule.effect),
  );
  const title =
    tone === "conflict"
      ? "规则存在冲突"
      : tone === "neutral"
        ? labels.join(" · ") || "暂无对应规则"
        : tone === "unknown"
          ? "信息不足"
          : effectLabel(tone) + actionLabel(state.action);
  const source = bundle.sources.find((entry) => entry.source_id === matched[0]?.source_id);
  const date = matched[0]?.last_verified_at?.slice(0, 10);
  return {
    tone,
    title,
    icon: statusIcons[tone],
    conditions: conditions.join(" · "),
    missing,
    unmet,
    disputed,
    source: matched.length ? (source?.title ?? "来源未收录") : null,
    date,
    verification: oldestVerification(matched),
    count: matched.length,
    zoneId,
  };
}

export function usePlaceDecision(getBundle: () => PlaceBundle) {
  const selected = computed(() => describe(getBundle(), state.zoneId, state.answer));
  const zones = computed(() => {
    const bundle = getBundle();
    return bundle.zones.map((zone) => {
      const evaluation = evaluatePlace(
        bundle,
        {
          animal: queryAnimal.value,
          action: state.action,
          zoneId: zone.zone_id,
          dateTime: state.answer?.evaluated_at,
          declaredRole:
            state.queryRole === "personal_coexistence_preference" ? "coexistence_preference" : null,
        },
        state.manifest,
      );
      return {
        name: zone.display_name,
        ...describe(bundle, zone.zone_id, evaluation?.answer ?? null),
      };
    });
  });
  return { selected, zones };
}
