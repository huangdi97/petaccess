/**
 * Deterministic PetAccess domain model — the language-neutral half of
 * `services/api/app/rulespec/model.py`.
 *
 * Field names are the *stored* snake_case names on purpose: a static dataset
 * file, a pytest golden fixture and this module must agree without a translation
 * layer, because a translation layer between two truth-carrying formats is how
 * the Web surface and the engine drift apart.
 *
 * No `enum` keyword anywhere in this package: the same source is executed
 * directly by Node (type stripping), bundled by Vite for the Web consumer, and
 * bundled by esbuild for the WeChat Mini Program. Only erasable TypeScript.
 */

export const ANIMAL_SCOPES = ["dog", "cat", "ordinary_pet", "service_dog", "other"] as const;
export type AnimalScope = (typeof ANIMAL_SCOPES)[number];

export const RULE_ACTIONS = [
  "enter",
  "pass_through",
  "stay",
  "walk",
  "off_leash",
  "ground_contact",
  "ride_elevator",
  "ride_transport",
  "use_facility",
  "dine",
  "stay_overnight",
] as const;
export type RuleAction = (typeof RULE_ACTIONS)[number];

export const RULE_EFFECTS = ["allowed", "prohibited", "conditional"] as const;
export type RuleEffect = (typeof RULE_EFFECTS)[number];

export const RULE_STATUSES = [
  "current",
  "superseded",
  "withdrawn",
  "disputed",
  "archived",
  "pending_review",
] as const;
export type RuleStatus = (typeof RULE_STATUSES)[number];

export const RESULT_STATUSES = [
  "MATCH",
  "CONDITIONAL",
  "RESTRICTED",
  "UNKNOWN",
  "CONFLICT",
] as const;
export type ResultStatus = (typeof RESULT_STATUSES)[number];

export const SERVICE_ROLES = ["none", "in_training", "working", "unknown"] as const;
export type ServiceRole = (typeof SERVICE_ROLES)[number];

export const RULE_LAYERS = ["LEGAL", "OPERATOR", "HOUSE", "GUIDANCE"] as const;
export type RuleLayer = (typeof RULE_LAYERS)[number];

export const MANDATORY_LEVELS = ["MANDATORY", "RECOMMENDED", "OPTIONAL"] as const;
export type MandatoryLevel = (typeof MANDATORY_LEVELS)[number];

export const SOURCE_TYPES = [
  "statute_or_regulation",
  "government_service",
  "official_operator_policy",
  "onsite_signage",
  "certified_verifier",
  "ordinary_user",
  "external_web_reference",
  "imported_dataset",
] as const;
export type SourceType = (typeof SOURCE_TYPES)[number];

export const DIRECTNESS_VALUES = ["direct", "secondary", "tertiary"] as const;
export type Directness = (typeof DIRECTNESS_VALUES)[number];

/**
 * A structured condition (design #11). Free text may only supplement; it never
 * drives matching. `value_json` carries `time_windows`/`date_windows` payloads.
 */
export interface Condition {
  condition_type: string;
  value_flag?: boolean | null;
  value_numeric?: number | null;
  value_text?: string | null;
  value_json?: unknown;
}

export interface Rule {
  id: string;
  animal_scope: AnimalScope;
  action: RuleAction;
  effect: RuleEffect;
  status?: RuleStatus;
  zone_id?: string | null;
  place_id?: string | null;
  /** ISO-8601 wall-clock. Offsets are ignored; see `time.ts`. */
  effective_from?: string | null;
  effective_to?: string | null;
  conditions?: Condition[];
  source_id?: string | null;
  supersedes_rule_id?: string | null;
  /** Provenance carried on the published rule so answers can cite it offline. */
  rule_layer?: RuleLayer | string | null;
  mandatory_level?: MandatoryLevel | string | null;
  source_scope_exact?: string | null;
  subject_scope_normalized?: string | null;
  normalization_type?: string | null;
  normative_effect?: string | null;
  operator_obligations?: string[] | null;
  holder_scope?: string | null;
}

export interface AnimalInput {
  species: "dog" | "cat" | "other" | string;
  service_role?: ServiceRole;
  weight_kg?: number | null;
  shoulder_height_cm?: number | null;
  count?: number | null;
  registration_status?: "registered" | "unregistered" | "unknown" | null;
  vaccination_status?: "vaccinated" | "unvaccinated" | "unknown" | null;
}

export interface QueryContext {
  animal: AnimalInput;
  place_id: string;
  /** ISO-8601 wall-clock. */
  date_time: string;
  intended_action: RuleAction;
  zone_id?: string | null;
  /** Mobile booking/behaviour context the consumer can express (R1 §15.5). */
  declared_role?: string | null;
}

export interface UnmetCondition {
  rule_id: string;
  condition_type: string;
  /** obligation | failed_check | outside_window */
  kind: string;
  detail?: string | null;
}

export interface UnknownInput {
  input: string;
  reason: string;
}

/**
 * The evaluator's answer. UNKNOWN is never rendered as allowed or prohibited —
 * there is no code path in this package that invents a verdict.
 */
export interface ApplicabilityResult {
  status: ResultStatus;
  matched_rules: string[];
  unmet_conditions: UnmetCondition[];
  unknown_inputs: UnknownInput[];
  reason_codes: string[];
  source_refs: string[];
}

/** A carve-out that replaces its base rule for a matching query (SG-REAL-01). */
export interface RuleException {
  id: string;
  rule_id: string;
  animal_scope: AnimalScope | string;
  effect?: RuleEffect | string;
  source_id?: string | null;
  status?: string | null;
  effective_from?: string | null;
  effective_to?: string | null;
}

/** Provenance facts the answer needs about one governing rule. */
export interface RuleFacts {
  rule_id: string;
  rule_layer?: string | null;
  mandatory_level?: string | null;
  source_id?: string | null;
  source_type?: SourceType | string | null;
  issuer?: string | null;
  directness?: string | null;
  issuer_verification?: string | null;
  evidence_strength?: string | null;
  source_url?: string | null;
  effective_from?: string | null;
  effective_to?: string | null;
  supersedes_rule_id?: string | null;
  source_scope_exact?: string | null;
  subject_scope_normalized?: string | null;
  normalization_type?: string | null;
}

export interface PlaceFacts {
  id: string;
  canonical_name: string;
  place_type: string;
}

export interface ZoneFacts {
  id: string;
  name: string;
  zone_type?: string;
}
