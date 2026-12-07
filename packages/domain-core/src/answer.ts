/**
 * Client AccessAnswer composer — the offline half of
 * `services/api/app/rulespec/access_answer.py`.
 *
 * The invariant carried over verbatim: the answer model has no field capable of
 * saying "officially confirmed" unless a first-party operator source exists, and
 * `assertNoUnbackedFirstPartyClaim` keeps it that way. A platform that cannot
 * cite its source must say so instead of sounding authoritative.
 *
 * Difference from the server composer, stated on purpose: the server arranges a
 * resolver-produced EffectiveRuleSet; this one arranges an ApplicabilityResult
 * produced by the *same* evaluator module. CONFLICT therefore maps to
 * effect "unknown" with `conflict_state.has_conflict = true` — a conflict is not
 * a verdict, and the client has no legal hierarchy to resolve it with.
 */
import type {
  ApplicabilityResult,
  PlaceFacts,
  QueryContext,
  Rule,
  RuleFacts,
  ZoneFacts,
} from "./types.ts";
import { compareWallClock } from "./time.ts";

export const ACCESS_ANSWER_VERSION = "access-answer/1-client";

/** Only values a named reviewer actually adjudicated get a sentence here. */
export const SOURCE_TYPE_SEMANTICS: Record<string, string> = {
  government_service: "政府平台转述园方口径",
};

export const SOURCE_TYPE_PUBLIC_LABELS: Record<string, string> = {
  statute_or_regulation: "法规",
  government_service: "政府服务",
  official_operator_policy: "管理方发布",
  onsite_signage: "现场标识",
  certified_verifier: "认证核验方",
  ordinary_user: "普通用户贡献",
  external_web_reference: "外部网页",
  imported_dataset: "导入数据",
};

export const DIRECTNESS_PUBLIC_LABELS: Record<string, string> = {
  direct: "直接依据",
  secondary: "间接依据",
};

const FORBIDDEN_CLAIMS = [
  "官方已确认",
  "官方确认",
  "运营方已确认",
  "operator first-party verified",
  "first-party verified",
  "一手来源已核验",
  "已核验一手来源",
];

export interface EvidenceEntry {
  rule_id: string;
  source_id: string | null;
  source_type: string | null;
  source_type_semantics: string | null;
  issuer: string | null;
  directness: string | null;
  issuer_verification: string | null;
  evidence_strength: string | null;
  source_url: string | null;
  first_party_operator_source_pending: boolean;
  provenance_statement: string;
}

export interface WhyStep {
  key: "animal" | "action" | "space" | "rules" | "conditions" | "unknown" | "sources";
  title: string;
  detail: string;
}

export interface ClientAccessAnswer {
  query_context: QueryContext;
  normative_result: {
    effect: "allowed" | "prohibited" | "conditional" | "unknown";
    compliance_state: string;
    status: ApplicabilityResult["status"];
    summary: string;
    governing_rule_ids: string[];
    governing_layer: string[];
    mandatory_levels: string[];
  };
  condition_evaluation: {
    conditions: { rule_id: string; condition_type: string; value?: unknown }[];
    unmet: ApplicabilityResult["unmet_conditions"];
    missing_inputs: string[];
    pending_exceptions: never[];
  };
  scope_summary: {
    place: PlaceFacts;
    zone: ZoneFacts | null;
    zone_requested: boolean;
    scope_level: "none" | "place" | "zone" | "mixed" | "jurisdiction";
    zone_scoped_rule_count: number;
    animal_scope_requested: unknown;
    declared_role: string | null;
  };
  evidence_state: {
    rules: EvidenceEntry[];
    first_party_operator_source_pending: boolean;
    first_party_operator_source_count: number;
    weakest_directness: string | null;
    acceptance_required: boolean;
  };
  conflict_state: {
    has_conflict: boolean;
    unresolved_conflicts: string[][];
    suppressed: { rule: string; reason: string }[];
  };
  rights_information: {
    normative_effects: string[];
    operator_obligations: string[];
    facilitation_required: boolean;
    holder_scopes: string[];
  };
  matched_rule_versions: Record<string, unknown>[];
  explanation_items: WhyStep[];
  next_actions: string[];
  evaluated_at: string;
  valid_from: string | null;
  valid_until: string | null;
  evaluation_version: string;
  dataset_version: string | null;
  dataset_published_at: string | null;
  /** True when the answer needed no engine beyond the published dataset. */
  offline_evaluable: true;
}

export function firstPartyOperatorSourceExists(facts: {
  source_type?: string | null;
  directness?: string | null;
}): boolean {
  return facts.source_type === "official_operator_policy" && facts.directness === "direct";
}

function publicIssuer(sourceType: string | null, issuer: string | null): string | null {
  if (sourceType === "ordinary_user") return "普通用户贡献（身份不公开）";
  return issuer;
}

function evidenceEntry(ruleId: string, facts: RuleFacts | undefined): EvidenceEntry {
  if (!facts) {
    return {
      rule_id: ruleId,
      source_id: null,
      source_type: null,
      source_type_semantics: null,
      issuer: null,
      directness: null,
      issuer_verification: null,
      evidence_strength: null,
      source_url: null,
      first_party_operator_source_pending: true,
      provenance_statement: "该规则没有可追溯来源 —— 来源缺失本身就是要显示的事实。",
    };
  }
  const sourceType = facts.source_type ?? null;
  const pending = !firstPartyOperatorSourceExists(facts);
  const semantics = SOURCE_TYPE_SEMANTICS[sourceType ?? ""] ?? null;
  const issuer = publicIssuer(sourceType, facts.issuer ?? null);
  const sourceLabel = SOURCE_TYPE_PUBLIC_LABELS[sourceType ?? ""] ?? "来源类型未记录";
  const parts: string[] = [];
  if (issuer) parts.push(`来源：${issuer}`);
  parts.push(`来源类型：${sourceLabel}`);
  if (semantics) parts.push(semantics);
  const directnessLabel = DIRECTNESS_PUBLIC_LABELS[facts.directness ?? ""];
  if (directnessLabel) parts.push(directnessLabel);
  if (pending) parts.push("尚未取得运营方一手来源");
  return {
    rule_id: ruleId,
    source_id: facts.source_id ?? null,
    source_type: sourceType,
    source_type_semantics: semantics,
    issuer,
    directness: facts.directness ?? null,
    issuer_verification: facts.issuer_verification ?? null,
    evidence_strength: facts.evidence_strength ?? null,
    source_url: facts.source_url ?? null,
    first_party_operator_source_pending: pending,
    provenance_statement: parts.join("；") + "。",
  };
}

function scopeLevel(
  governing: Rule[],
  zoneId: string | null,
): ClientAccessAnswer["scope_summary"]["scope_level"] {
  if (governing.length === 0) return "none";
  const layers = new Set(governing.map((rule) => rule.rule_layer ?? null));
  if (layers.size === 1 && layers.has("LEGAL")) return "jurisdiction";
  if (zoneId && governing.every((rule) => rule.zone_id != null)) return "zone";
  if (governing.every((rule) => rule.zone_id == null)) return "place";
  return "mixed";
}

function normativeSummary(
  effect: string,
  placeName: string,
  zoneName: string | null,
  status: ApplicabilityResult["status"],
): string {
  const where = zoneName ? `${placeName}·${zoneName}` : placeName;
  if (status === "CONFLICT") {
    return `${where}：已发布规则之间存在直接冲突，客户端不予裁定 —— 请查看来源后判断。`;
  }
  if (effect === "prohibited") return `${where}：禁止。`;
  if (effect === "allowed") return `${where}：允许。`;
  if (effect === "conditional") return `${where}：有条件允许 —— 条件见 condition_evaluation。`;
  return `${where}：规则未知（未覆盖），不得据此认为允许。`;
}

export interface ClientAnswerInput {
  query: QueryContext;
  place: PlaceFacts;
  zone?: ZoneFacts | null;
  result: ApplicabilityResult;
  rules: Rule[];
  rule_facts?: Record<string, RuleFacts>;
  dataset?: { dataset_version: string; published_at: string } | null;
  now: string;
}

/** Assemble the answer without ever re-deciding the effect. */
export function buildClientAnswer(input: ClientAnswerInput): ClientAccessAnswer {
  const { query, place, result, rules, now } = input;
  const zone = input.zone ?? null;
  const facts = input.rule_facts ?? {};
  const governingIds = result.matched_rules;
  const byId = new Map(rules.map((rule) => [rule.id, rule]));
  const governing = governingIds
    .map((id) => byId.get(id))
    .filter((rule): rule is Rule => rule != null);

  const effect: ClientAccessAnswer["normative_result"]["effect"] =
    result.status === "MATCH"
      ? "allowed"
      : result.status === "RESTRICTED"
        ? "prohibited"
        : result.status === "CONDITIONAL"
          ? "conditional"
          : "unknown";
  const complianceState =
    result.status === "CONFLICT"
      ? "POTENTIAL_CONFLICT"
      : result.status === "UNKNOWN"
        ? "UNKNOWN"
        : "DETERMINED";

  const evidence = governingIds.map((id) => evidenceEntry(id, facts[id]));
  const pendings = evidence.map((entry) => entry.first_party_operator_source_pending);
  const missingInputs = result.unknown_inputs.map((item) => item.input);

  const conditions: ClientAccessAnswer["condition_evaluation"]["conditions"] = [];
  for (const rule of governing) {
    for (const cond of rule.conditions ?? []) {
      conditions.push({
        rule_id: rule.id,
        condition_type: cond.condition_type,
        value: cond.value_json ?? cond.value_text ?? cond.value_numeric ?? cond.value_flag,
      });
    }
  }

  const normativeEffects = [
    ...new Set(governing.map((r) => r.normative_effect).filter((v): v is string => Boolean(v))),
  ].sort();
  const obligations: string[] = [];
  for (const rule of governing) {
    for (const obligation of rule.operator_obligations ?? []) {
      if (!obligations.includes(obligation)) obligations.push(obligation);
    }
  }

  const validUntils = governingIds
    .map((id) => facts[id]?.effective_to)
    .filter((v): v is string => Boolean(v));
  const validFroms = governingIds
    .map((id) => facts[id]?.effective_from)
    .filter((v): v is string => Boolean(v));
  const earliest = (values: string[]): string | null =>
    values.length === 0 ? null : values.reduce((a, b) => (compareWallClock(a, b) <= 0 ? a : b));

  const zoneRequested = Boolean(query.zone_id);
  const level = scopeLevel(governing, zone?.id ?? null);
  const nextActions = buildNextActions(effect, missingInputs, level, zoneRequested, result.status);

  const answer: ClientAccessAnswer = {
    query_context: query,
    normative_result: {
      effect,
      compliance_state: complianceState,
      status: result.status,
      summary: normativeSummary(effect, place.canonical_name, zone?.name ?? null, result.status),
      governing_rule_ids: governingIds,
      governing_layer: [
        ...new Set(governing.map((r) => r.rule_layer).filter((v): v is string => Boolean(v))),
      ].sort(),
      mandatory_levels: [
        ...new Set(governing.map((r) => r.mandatory_level).filter((v): v is string => Boolean(v))),
      ].sort(),
    },
    condition_evaluation: {
      conditions,
      unmet: result.unmet_conditions,
      missing_inputs: missingInputs,
      pending_exceptions: [],
    },
    scope_summary: {
      place,
      zone,
      zone_requested: zoneRequested,
      scope_level: level,
      zone_scoped_rule_count: governing.filter((rule) => rule.zone_id != null).length,
      animal_scope_requested: query.animal ?? null,
      declared_role: query.declared_role ?? null,
    },
    evidence_state: {
      rules: evidence,
      first_party_operator_source_pending: pendings.length > 0 ? pendings.some(Boolean) : true,
      first_party_operator_source_count: pendings.filter((pending) => !pending).length,
      weakest_directness: weakest(evidence.map((entry) => entry.directness)),
      acceptance_required: evidence.some(
        (entry) =>
          entry.evidence_strength === "search_snippet" || entry.evidence_strength === "social_lead",
      ),
    },
    conflict_state: {
      has_conflict: result.status === "CONFLICT",
      unresolved_conflicts:
        result.status === "CONFLICT" && governingIds.length > 1 ? [governingIds] : [],
      suppressed: [],
    },
    rights_information: {
      normative_effects: normativeEffects,
      operator_obligations: obligations,
      facilitation_required: normativeEffects.includes("facilitation_required"),
      holder_scopes: [
        ...new Set(governing.map((r) => r.holder_scope).filter((v): v is string => Boolean(v))),
      ].sort(),
    },
    matched_rule_versions: governing.map((rule) => ({
      rule_id: rule.id,
      rule_layer: rule.rule_layer ?? null,
      mandatory_level: rule.mandatory_level ?? null,
      zone_id: rule.zone_id ?? null,
      source_scope_exact: rule.source_scope_exact ?? null,
      subject_scope_normalized: rule.subject_scope_normalized ?? null,
      normalization_type: rule.normalization_type ?? null,
      normative_effect: rule.normative_effect ?? null,
      effective_from: facts[rule.id]?.effective_from ?? rule.effective_from ?? null,
      effective_to: facts[rule.id]?.effective_to ?? rule.effective_to ?? null,
      supersedes_rule_id: facts[rule.id]?.supersedes_rule_id ?? rule.supersedes_rule_id ?? null,
    })),
    explanation_items: buildWhySteps(query, place, zone, governing, result, evidence),
    next_actions: nextActions,
    evaluated_at: now,
    valid_from: earliest(validFroms),
    valid_until: earliest(validUntils),
    evaluation_version: ACCESS_ANSWER_VERSION,
    dataset_version: input.dataset?.dataset_version ?? null,
    dataset_published_at: input.dataset?.published_at ?? null,
    offline_evaluable: true,
  };
  assertNoUnbackedFirstPartyClaim(answer);
  return answer;
}

function weakest(directness: (string | null)[]): string | null {
  const order: Record<string, number> = { direct: 0, secondary: 1, tertiary: 2 };
  const known = directness.filter((value): value is string => value != null && value in order);
  if (known.length === 0) return null;
  return known.reduce((worst, value) => (order[value] > order[worst] ? value : worst));
}

function buildNextActions(
  effect: string,
  missingInputs: string[],
  level: string,
  zoneRequested: boolean,
  status: ApplicabilityResult["status"],
): string[] {
  const actions: string[] = [];
  if (missingInputs.length > 0) {
    actions.push(`补充 ${missingInputs.join("、")} 后可得到更确定的结论。`);
  }
  if (status === "CONFLICT") {
    actions.push("已发布规则相互冲突 —— 这是需要人工裁决的数据问题，请不要把任一条读成结论。");
  }
  if (effect === "unknown") {
    actions.push("当前没有已发布规则覆盖这次查询 —— 未知不等于允许。");
    if (!zoneRequested) {
      actions.push(
        "该场所的规则可能落在具体区域上。指定区域后重新求值，不要把场所整体读成任何一个结论。",
      );
    } else if (level === "none") {
      actions.push("可以现场拍摄规则牌提交核验。");
    }
  }
  if (effect === "conditional") actions.push("结论附有条件，进入前请逐条确认。");
  return actions;
}

function buildWhySteps(
  query: QueryContext,
  place: PlaceFacts,
  zone: ZoneFacts | null,
  governing: Rule[],
  result: ApplicabilityResult,
  evidence: EvidenceEntry[],
): WhyStep[] {
  const animal = query.animal;
  const animalParts = [
    animal.species === "dog" ? "犬" : animal.species === "cat" ? "猫" : "其他动物",
  ];
  if (animal.service_role === "working" || animal.service_role === "in_training")
    animalParts.push("服务犬身份");
  if (animal.weight_kg != null) animalParts.push(`${animal.weight_kg}kg`);
  if (animal.shoulder_height_cm != null) animalParts.push(`肩高 ${animal.shoulder_height_cm}cm`);
  const steps: WhyStep[] = [
    { key: "animal", title: "当前动物", detail: animalParts.join(" · ") },
    { key: "action", title: "当前行为", detail: query.intended_action },
    {
      key: "space",
      title: "当前空间",
      detail: zone ? `${place.canonical_name} · ${zone.name}` : place.canonical_name,
    },
  ];
  steps.push({
    key: "rules",
    title: "适用规则",
    detail:
      governing.length === 0
        ? "没有已发布规则覆盖这次查询。"
        : governing
            .map(
              (rule) =>
                `${rule.id}（${rule.effect}${rule.mandatory_level ? ` · ${rule.mandatory_level}` : ""}）`,
            )
            .join("；"),
  });
  const unmet = result.unmet_conditions;
  steps.push({
    key: "conditions",
    title: "条件匹配",
    detail:
      unmet.length === 0
        ? "没有未满足的附加条件。"
        : unmet.map((item) => `${item.condition_type}（${item.kind}）`).join("；"),
  });
  steps.push({
    key: "unknown",
    title: "未知事项",
    detail:
      result.unknown_inputs.length === 0
        ? "本次查询没有缺失输入。"
        : result.unknown_inputs.map((item) => `${item.input}：${item.reason}`).join("；"),
  });
  steps.push({
    key: "sources",
    title: "来源",
    detail:
      evidence.length === 0
        ? "无适用来源。"
        : evidence.map((entry) => `${entry.rule_id} ← ${entry.provenance_statement}`).join(" "),
  });
  return steps;
}

/** Throws when the answer claims a first-party confirmation it cannot back. */
export function assertNoUnbackedFirstPartyClaim(answer: ClientAccessAnswer): void {
  if (answer.evidence_state.first_party_operator_source_count > 0) return;
  const blob = JSON.stringify(answer);
  const hits = FORBIDDEN_CLAIMS.filter((claim) => blob.includes(claim));
  if (hits.length > 0) {
    throw new Error(
      `AccessAnswer 在无一手运营方来源时含越权表述 ${hits.join(", ")} —— 不得把「政府平台转述」读成「官方已确认」。`,
    );
  }
}
