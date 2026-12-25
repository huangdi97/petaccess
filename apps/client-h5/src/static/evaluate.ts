/**
 * Individual judgement for one place and one query context.
 *
 * Split from `runtime.ts` to stay inside the engineering gate's ts budget, and
 * kept separate on purpose: this module is the *decision* path, while runtime.ts
 * is the data path (sources, repositories, search).
 */
import { buildClientAnswer, evaluate, nowIso } from "@petaccess/domain-core";
import type {
  AnimalInput,
  ApplicabilityResult,
  ClientAccessAnswer,
  QueryContext as DomainQueryContext,
  RuleAction,
  RuleFacts,
} from "@petaccess/domain-core";
import type { CityDataset } from "@petaccess/static-data";
import type { PlaceBundle } from "./runtime.ts";

export type RuleBucket = "allowed" | "prohibited" | "conditional";

export interface EvaluatedPlace {
  result: ApplicabilityResult;
  answer: ClientAccessAnswer;
}

export interface EvaluateOptions {
  animal: AnimalInput | null;
  action: RuleAction;
  zoneId?: string | null;
  declaredRole?: string | null;
  dateTime?: string;
}
/**
 * Individual judgement for one query context. Returns null when the person has
 * expressed no animal context — a browsing reader gets the published rules, not
 * a verdict invented on their behalf.
 */
export function evaluatePlace(
  bundle: PlaceBundle,
  options: EvaluateOptions,
  dataset: { dataset_version: string; published_at: string } | null,
): EvaluatedPlace | null {
  if (!options.animal) return null;
  const query: DomainQueryContext = {
    animal: options.animal,
    place_id: bundle.place.place_id,
    date_time: options.dateTime ?? nowIso(),
    intended_action: options.action,
    zone_id: options.zoneId ?? null,
    declared_role: options.declaredRole ?? null,
  };
  const result = evaluate(query, bundle.rules);
  const facts: Record<string, RuleFacts> = {};
  for (const source of bundle.sources) {
    for (const rule of bundle.rules) {
      if (rule.source_id !== source.source_id) continue;
      facts[rule.id] = {
        ...facts[rule.id],
        rule_id: rule.id,
        source_id: source.source_id,
        source_type: source.source_type,
        issuer: source.issuer,
        directness: source.directness,
        issuer_verification: source.issuer_verification,
        evidence_strength: source.evidence_strength,
        source_url: source.url,
        rule_layer: rule.rule_layer ?? null,
        mandatory_level: rule.mandatory_level ?? null,
        effective_from: rule.effective_from ?? null,
        effective_to: rule.effective_to ?? null,
        supersedes_rule_id: rule.supersedes_rule_id ?? null,
        source_scope_exact: rule.source_scope_exact ?? null,
      };
    }
  }
  for (const rule of bundle.rules) {
    if (!facts[rule.id]) {
      facts[rule.id] = {
        rule_id: rule.id,
        source_id: rule.source_id,
        effective_from: rule.effective_from ?? null,
      };
    }
  }
  const answer = buildClientAnswer({
    query,
    place: {
      id: bundle.place.place_id,
      canonical_name: bundle.place.display_name,
      place_type: bundle.place.category,
    },
    zone: toZoneFacts(bundle.zones.find((zone) => zone.zone_id === options.zoneId) ?? null),
    result,
    rules: bundle.rules,
    rule_facts: facts,
    dataset,
    now: query.date_time,
  });
  return { result, answer };
}

function toZoneFacts(
  zone: CityDataset["zones"][number] | null,
): { id: string; name: string; zone_type: string } | null {
  if (!zone) return null;
  return { id: zone.zone_id, name: zone.display_name, zone_type: zone.zone_type };
}

export function animalFromPet(
  pet: {
    species: "dog" | "cat" | "other";
    weight_kg: number | null;
    shoulder_height_cm: number | null;
    service_role: "none" | "in_training" | "working" | "unknown";
  },
  count = 1,
): AnimalInput {
  return {
    species: pet.species,
    service_role: pet.service_role,
    weight_kg: pet.weight_kg,
    shoulder_height_cm: pet.shoulder_height_cm,
    count,
  };
}
