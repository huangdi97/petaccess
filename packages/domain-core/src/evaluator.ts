/**
 * Deterministic rule evaluator — TypeScript port of
 * `services/api/app/rulespec/evaluator.py` (ADR-005, design #12, R1 ADR-034).
 *
 * Contract, unchanged from the engine it ports:
 * - pure functions; no DB, no I/O, no LLM, no clock reads (time comes in the query)
 * - input: QueryContext + Rule[] (+ optional RuleException[])
 * - output: ApplicabilityResult with status in
 *   {MATCH, CONDITIONAL, RESTRICTED, UNKNOWN, CONFLICT}
 *
 * Status semantics — the whole point of the module:
 * - RESTRICTED wins over everything except explicit conflicts.
 * - CONFLICT: opposing current determinations that specificity cannot resolve.
 * - UNKNOWN: nothing governs, or a governing rule needs an input the query lacks.
 *   UNKNOWN is never rendered as allowed or prohibited.
 * - CONDITIONAL: allows but carries unmet obligations.
 * - MATCH: allows with no missing input.
 *
 * Parity is enforced by `tests/domain-parity` (Python golden fixtures recorded
 * from the real engine). Any change here must keep that suite green.
 */
import type {
  AnimalInput,
  ApplicabilityResult,
  Condition,
  QueryContext,
  Rule,
  RuleAction,
  RuleException,
  UnmetCondition,
  UnknownInput,
} from "./types.ts";
import { compareWallClock, parseWallClock } from "./time.ts";

/** A rule in any of these statuses does not govern current queries. */
const NON_GOVERNING = new Set(["superseded", "withdrawn", "archived"]);

/** Condition types whose semantics are "the animal/party must provide X". */
const OBLIGATION_CONDITIONS = new Set([
  "leash_required",
  "muzzle_required",
  "carrier_required",
  "stroller_required",
  "no_ground",
  "registration_required",
  "vaccination_required",
  "reservation_required",
  "advance_notice_required",
  "designated_entrance",
  "designated_elevator",
  "designated_route",
]);

/** Condition types whose numeric thresholds need the query's animal data. */
const THRESHOLD_CONDITIONS = new Set([
  "max_weight_kg",
  "min_weight_kg",
  "max_shoulder_height_cm",
  "max_count",
]);

const SERVICE_ROLES_WORKING = new Set(["working", "in_training", "unknown"]);

function animalScopeMatches(rule: Pick<Rule, "animal_scope">, animal: AnimalInput): boolean {
  const role = animal.service_role ?? "none";
  if (rule.animal_scope === "service_dog") {
    // a service-dog rule only ever governs a service-dog query
    return animal.species === "dog" && SERVICE_ROLES_WORKING.has(role);
  }
  // A generic species rule cannot establish the rights of a service team.
  if (role === "working" || role === "in_training") return false;
  if (rule.animal_scope === "ordinary_pet") {
    // service dogs carry their own access right; an ordinary-pet rule is not it
    return animal.species === "dog" || animal.species === "cat" || animal.species === "other";
  }
  if (rule.animal_scope === "dog") return animal.species === "dog";
  if (rule.animal_scope === "cat") return animal.species === "cat";
  return true; // other
}

function ruleInScope(rule: Rule, ctx: QueryContext, now: string): boolean {
  if (rule.status != null && NON_GOVERNING.has(rule.status)) return false;
  if (!animalScopeMatches(rule, ctx.animal)) return false;
  if (rule.action !== ctx.intended_action) return false;
  if (rule.zone_id != null && ctx.zone_id !== rule.zone_id) return false;
  if (rule.place_id != null && rule.place_id !== ctx.place_id) return false;
  if (rule.zone_id == null && rule.place_id == null) return false;
  if (rule.effective_from != null && compareWallClock(now, rule.effective_from) < 0) return false;
  if (rule.effective_to != null && compareWallClock(now, rule.effective_to) > 0) return false;
  return true;
}

interface TimeWindow {
  days?: number[] | null;
  start?: string | null;
  end?: string | null;
}

/**
 * `time_windows` payload: `[{days:[0..6], start:"21:00", end:"23:30"}]`.
 * Wraparound allowed (22:00–02:00). Empty/invalid windows => not inside.
 */
export function timeInWindows(nowIso: string, windows: unknown): boolean {
  if (!windows) return false;
  const list = Array.isArray(windows) ? windows : [windows];
  const now = parseWallClock(nowIso);
  for (const raw of list) {
    if (raw == null || typeof raw !== "object") continue;
    const window = raw as TimeWindow;
    if (window.days != null && !window.days.includes(now.weekday)) continue;
    const start = window.start;
    const end = window.end;
    if (!start || !end) continue;
    const s = parseHhMm(start);
    const e = parseHhMm(end);
    if (s == null || e == null) continue;
    if (s <= e) {
      if (s <= now.minutesOfDay && now.minutesOfDay < e) return true;
    } else if (now.minutesOfDay >= s || now.minutesOfDay < e) {
      return true;
    }
  }
  return false;
}

function parseHhMm(value: string): number | null {
  const parts = value.split(":");
  if (parts.length < 2) return null;
  const hour = Number(parts[0]);
  const minute = Number(parts[1]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  return hour * 60 + minute;
}

/** Returns `[satisfied, unknownInputKey]` — the same tuple the engine returns. */
function evalCondition(cond: Condition, ctx: QueryContext, now: string): [boolean, string | null] {
  const animal = ctx.animal;
  const type = cond.condition_type;
  if (OBLIGATION_CONDITIONS.has(type)) {
    // An obligation is satisfied only when it is stated to be false for this
    // query ("no leash needed"); otherwise it is unmet, never assumed met.
    if (cond.value_flag === false) return [true, null];
    return [false, null];
  }
  if (THRESHOLD_CONDITIONS.has(type)) {
    const numeric = cond.value_numeric;
    if (numeric == null) return [true, null]; // malformed: never fabricate a verdict
    if (type === "max_weight_kg") {
      if (animal.weight_kg == null) return [false, "weight_kg"];
      return [animal.weight_kg <= numeric, null];
    }
    if (type === "min_weight_kg") {
      if (animal.weight_kg == null) return [false, "weight_kg"];
      return [animal.weight_kg >= numeric, null];
    }
    if (type === "max_shoulder_height_cm") {
      if (animal.shoulder_height_cm == null) return [false, "shoulder_height_cm"];
      return [animal.shoulder_height_cm <= numeric, null];
    }
    if (type === "max_count") {
      if (animal.count == null) return [false, "count"];
      return [animal.count <= (numeric || 1), null];
    }
  }
  if (type === "time_windows") {
    return [timeInWindows(now, cond.value_json), null];
  }
  if (type === "date_windows") {
    return [timeInWindows(now, cond.value_json), null];
  }
  // free-text / note-only conditions never block by themselves
  return [true, null];
}

function matchExceptions(
  rules: Rule[],
  ctx: QueryContext,
  now: string,
  exceptions: RuleException[],
): Map<string, RuleException> {
  const byId = new Map(rules.map((rule) => [rule.id, rule]));
  const matched = new Map<string, RuleException>();
  for (const exc of exceptions) {
    const base = byId.get(String(exc.rule_id));
    if (!base) continue;
    if (!exc.source_id) continue; // an exception without provenance never applies
    if (String(exc.status ?? "current") !== "current") continue;
    if (exc.effective_from != null && compareWallClock(now, exc.effective_from) < 0) continue;
    if (exc.effective_to != null && compareWallClock(now, exc.effective_to) > 0) continue;
    // An unknown animal_scope cannot be evaluated deterministically; the
    // dataset validator rejects it at build time, and here it is skipped rather
    // than silently widened to "matches everything".
    if (!isKnownScope(String(exc.animal_scope))) continue;
    if (
      !animalScopeMatches({ animal_scope: exc.animal_scope as Rule["animal_scope"] }, ctx.animal)
    ) {
      continue;
    }
    const prev = matched.get(base.id);
    if (prev != null && String(prev.effect) !== String(exc.effect)) {
      continue; // conflicting exceptions: keep the base rule governing
    }
    if (!matched.has(base.id)) matched.set(base.id, exc);
  }
  return matched;
}

function isKnownScope(value: string): boolean {
  return (
    value === "dog" ||
    value === "cat" ||
    value === "ordinary_pet" ||
    value === "service_dog" ||
    value === "other"
  );
}

function applyExceptions(rules: Rule[], matched: Map<string, RuleException>): Rule[] {
  const out: Rule[] = [];
  for (const rule of rules) {
    const exc = matched.get(rule.id);
    if (!exc) {
      out.push(rule);
      continue;
    }
    out.push({
      id: `exc:${exc.id ?? "?"}`,
      animal_scope: exc.animal_scope as Rule["animal_scope"],
      action: rule.action,
      effect: (exc.effect ?? "allowed") as Rule["effect"],
      status: rule.status,
      zone_id: rule.zone_id,
      place_id: rule.place_id,
      effective_from: rule.effective_from,
      effective_to: rule.effective_to,
      source_id: String(exc.source_id),
    });
  }
  return out;
}

/**
 * Zone-level rules shadow place-level rules on the same (scope, action), so a
 * zone's explicit rule always wins over the place's blanket rule
 * (design #12 "Zone 覆盖 Place") — without ever fabricating a result.
 */
function resolveSpecificity(inScope: Rule[], ctx: QueryContext): Rule[] {
  const groups = new Map<string, Rule[]>();
  for (const rule of inScope) {
    const key = `${rule.animal_scope}\u0000${rule.action}`;
    const bucket = groups.get(key);
    if (bucket) bucket.push(rule);
    else groups.set(key, [rule]);
  }
  const resolved: Rule[] = [];
  for (const members of groups.values()) {
    const zoneRules = members.filter((rule) => rule.zone_id != null);
    if (ctx.zone_id != null && zoneRules.length > 0) resolved.push(...zoneRules);
    else resolved.push(...members);
  }
  return resolved;
}

function sourceRefs(rules: Rule[]): string[] {
  return [
    ...new Set(rules.map((rule) => rule.source_id).filter((id): id is string => Boolean(id))),
  ].sort();
}

/** Evaluate one query against the rules published for one place. */
export function evaluate(
  ctx: QueryContext,
  rules: Rule[],
  exceptions: RuleException[] = [],
): ApplicabilityResult {
  const now = ctx.date_time;
  const matchedExceptions = matchExceptions(rules, ctx, now, exceptions);
  const effectiveRules =
    matchedExceptions.size > 0 ? applyExceptions(rules, matchedExceptions) : rules;

  const inScope = effectiveRules.filter((rule) => ruleInScope(rule, ctx, now));
  if (inScope.length === 0) {
    return {
      status: "UNKNOWN",
      matched_rules: [],
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["no_rule_in_scope"],
      source_refs: [],
    };
  }

  const resolved = resolveSpecificity(inScope, ctx);
  const prohibited = resolved.filter((rule) => rule.effect === "prohibited");
  const allowed = resolved.filter((rule) => rule.effect === "allowed");
  const conditional = resolved.filter((rule) => rule.effect === "conditional");

  if (prohibited.length > 0 && allowed.length > 0) {
    return {
      status: "CONFLICT",
      matched_rules: [...prohibited.map((r) => r.id), ...allowed.map((r) => r.id)],
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["conflicting_rules_allowed_vs_prohibited"],
      source_refs: sourceRefs(resolved),
    };
  }

  const refs = sourceRefs(resolved);
  const matchedIds = resolved.map((rule) => rule.id);

  if (prohibited.length > 0) {
    return {
      status: "RESTRICTED",
      matched_rules: matchedIds,
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["explicit_prohibition"],
      source_refs: refs,
    };
  }

  if (conditional.length > 0) {
    const unmet: UnmetCondition[] = [];
    const unknown: UnknownInput[] = [];
    for (const rule of conditional) {
      for (const cond of rule.conditions ?? []) {
        const [satisfied, unknownKey] = evalCondition(cond, ctx, now);
        if (satisfied) continue;
        if (unknownKey != null) {
          unknown.push({ input: unknownKey, reason: `rule ${rule.id} requires ${unknownKey}` });
          continue;
        }
        unmet.push({ rule_id: rule.id, condition_type: cond.condition_type, kind: "obligation" });
      }
    }
    if (unknown.length > 0) {
      return {
        status: "UNKNOWN",
        matched_rules: matchedIds,
        unmet_conditions: unmet,
        unknown_inputs: unknown,
        reason_codes: ["missing_query_input"],
        source_refs: refs,
      };
    }
    if (unmet.length > 0) {
      return {
        status: "CONDITIONAL",
        matched_rules: matchedIds,
        unmet_conditions: unmet,
        unknown_inputs: [],
        reason_codes: ["conditions_unmet"],
        source_refs: refs,
      };
    }
    return {
      status: "MATCH",
      matched_rules: matchedIds,
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["conditional_conditions_met"],
      source_refs: refs,
    };
  }

  if (allowed.length > 0) {
    return {
      status: "MATCH",
      matched_rules: matchedIds,
      unmet_conditions: [],
      unknown_inputs: [],
      reason_codes: ["explicitly_allowed"],
      source_refs: refs,
    };
  }

  return {
    status: "UNKNOWN",
    matched_rules: [],
    unmet_conditions: [],
    unknown_inputs: [],
    reason_codes: ["no_rule_in_scope"],
    source_refs: [],
  };
}

/** Exposed for tests and for the maintainer tooling. */
export const EVALUATOR_LIMITS = {
  obligation_conditions: OBLIGATION_CONDITIONS,
  threshold_conditions: THRESHOLD_CONDITIONS,
  non_governing_statuses: NON_GOVERNING,
} as const;

export type { RuleAction };
