/**
 * Dataset validation gate. The builder must fail closed: an invalid input
 * produces a non-zero exit and NO bundle, never a warning and a bundle.
 */
import {
  ANIMAL_SCOPES,
  RULE_ACTIONS,
  RULE_EFFECTS,
  RULE_STATUSES,
} from "../../domain-core/src/types.ts";
import {
  CATEGORIES,
  DISPUTE_REASONS,
  DISPUTE_STATUSES,
  PLACE_LIFECYCLE,
  PUBLIC_SCHEMA_VERSION,
  MEDIA_RIGHTS,
  MEDIA_ROLES,
  MEDIA_TARGETS,
  PUBLICATION_STATUSES,
} from "./types.ts";
import type {
  CityDataset,
  EvidenceRecord,
  FacilityRecord,
  PlaceRecord,
  PublicManifest,
  RealityRecord,
  RuleRecord,
  SearchIndex,
  SourceRecord,
  ZoneRecord,
} from "./types.ts";

export interface ValidationError {
  path: string;
  message: string;
}

export interface ValidationReport {
  errors: ValidationError[];
  warnings: ValidationError[];
  stats: {
    cities: number;
    places: number;
    rules: number;
    reality: number;
    sources: number;
    places_with_coordinates: number;
    places_without_coordinates: number;
  };
}

export const FORBIDDEN_KEYS = [
  "user_id",
  "owner_id",
  "account_id",
  "email",
  "phone",
  "jwt",
  "token",
  "password",
  "secret",
  "api_key",
  "pet",
  "pet_id",
  "pets",
  "preference",
  "preferences",
  "private_notes",
  "reviewer_note",
  "reviewer_email",
  "uploader_id",
  "s3_key",
  "storage_key",
  "avatar_url",
] as const;

const ISO_DATE = /^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?/;

/** Condition types that require the visitor to do something (see evaluator.ts). */
const OBLIGATION_CONDITION_TYPES = new Set([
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

function isIso(value: unknown): boolean {
  return typeof value === "string" && ISO_DATE.test(value);
}

function isNonEmptyString(value: unknown): boolean {
  return typeof value === "string" && value.trim().length > 0;
}

/**
 * Keys are matched as whole underscore-separated segments, plus multi-word
 * tokens as substrings. `owner_email` and `user_id` are rejected; `source_id`
 * and `place_id` are ordinary public identifiers and are not.
 */
export function isForbiddenKey(key: string): boolean {
  const normalized = key.toLowerCase();
  if ((FORBIDDEN_KEYS as readonly string[]).includes(normalized)) return true;
  const segments = normalized.split("_");
  for (const forbidden of FORBIDDEN_KEYS) {
    if (forbidden.includes("_") && normalized.includes(forbidden)) return true;
    if (!forbidden.includes("_") && segments.includes(forbidden)) return true;
  }
  return false;
}

/** Recursively reject any private identifier that must never be published. */
export function scanForbiddenKeys(
  value: unknown,
  path = "$",
  found: ValidationError[] = [],
): ValidationError[] {
  if (Array.isArray(value)) {
    value.forEach((item, index) => scanForbiddenKeys(item, `${path}[${index}]`, found));
    return found;
  }
  if (value != null && typeof value === "object") {
    for (const [key, nested] of Object.entries(value as Record<string, unknown>)) {
      if (isForbiddenKey(key)) {
        found.push({
          path: `${path}.${key}`,
          message: `forbidden private field "${key}" in a public bundle`,
        });
      }
      scanForbiddenKeys(nested, `${path}.${key}`, found);
    }
  }
  return found;
}

export function validateCityDataset(
  cityId: string,
  dataset: Omit<CityDataset, "city_id" | "search_index">,
  report: ValidationReport,
): void {
  const fail = (path: string, message: string) => report.errors.push({ path, message });

  const placeIds = new Set<string>();
  for (const place of dataset.places) {
    const at = `cities/${cityId}/places/${place.place_id}`;
    if (!isNonEmptyString(place.place_id)) fail(at, "place_id is required");
    if (placeIds.has(place.place_id)) fail(at, "duplicate place_id");
    placeIds.add(place.place_id);
    if (!isNonEmptyString(place.display_name)) fail(at, "display_name is required");
    if (place.city_id !== cityId)
      fail(at, `place.city_id ${place.city_id} != bundle city ${cityId}`);
    if (!(CATEGORIES as readonly string[]).includes(place.category))
      fail(at, `unknown category ${place.category}`);
    if (!(PLACE_LIFECYCLE as readonly string[]).includes(place.lifecycle_status)) {
      fail(at, `unknown lifecycle_status ${place.lifecycle_status}`);
    }
    if (!isIso(place.updated_at)) fail(at, "updated_at must be an ISO date");
    if (place.location != null) {
      if (
        typeof place.location.lat !== "number" ||
        place.location.lat < -90 ||
        place.location.lat > 90
      ) {
        fail(at, "location.lat out of range");
      }
      if (
        typeof place.location.lng !== "number" ||
        place.location.lng < -180 ||
        place.location.lng > 180
      ) {
        fail(at, "location.lng out of range");
      }
      if (!isNonEmptyString(place.coordinate_source)) {
        fail(at, "coordinate_source is required whenever a coordinate is published");
      }
    }
    if (!Array.isArray(place.aliases)) fail(at, "aliases must be an array");
    report.stats.places += 1;
    if (place.location) report.stats.places_with_coordinates += 1;
    else report.stats.places_without_coordinates += 1;
  }

  const zoneIds = new Set<string>();
  for (const zone of dataset.zones) {
    const at = `cities/${cityId}/zones/${zone.zone_id}`;
    if (zoneIds.has(zone.zone_id)) fail(at, "duplicate zone_id");
    zoneIds.add(zone.zone_id);
    if (!placeIds.has(zone.place_id)) fail(at, `zone references unknown place ${zone.place_id}`);
    if (!isNonEmptyString(zone.display_name)) fail(at, "zone display_name is required");
  }

  const sourceIds = new Set<string>();
  for (const source of dataset.sources) {
    const at = `cities/${cityId}/sources/${source.source_id}`;
    if (sourceIds.has(source.source_id)) fail(at, "duplicate source_id");
    sourceIds.add(source.source_id);
    if (!isNonEmptyString(source.source_type)) fail(at, "source_type is required");
    if (!isNonEmptyString(source.title)) fail(at, "source title is required");
    if (!isIso(source.retrieved_at)) fail(at, "retrieved_at must be an ISO date");
    if (source.url != null && !/^https?:\/\//.test(source.url)) {
      fail(at, "source url must be http(s) when present");
    }
    report.stats.sources += 1;
  }

  const ruleIds = new Set<string>();
  for (const rule of dataset.rules) {
    const at = `cities/${cityId}/rules/${rule.id}`;
    if (ruleIds.has(rule.id)) fail(at, "duplicate rule id");
    ruleIds.add(rule.id);
    if (!placeIds.has(rule.place_id)) fail(at, `rule references unknown place ${rule.place_id}`);
    if (rule.zone_id != null && !zoneIds.has(rule.zone_id))
      fail(at, "rule references unknown zone");
    if (!(ANIMAL_SCOPES as readonly string[]).includes(rule.animal_scope))
      fail(at, `unknown animal_scope ${rule.animal_scope}`);
    if (!(RULE_ACTIONS as readonly string[]).includes(rule.action))
      fail(at, `unknown action ${rule.action}`);
    if (!(RULE_EFFECTS as readonly string[]).includes(rule.effect))
      fail(at, `unknown effect ${rule.effect}`);
    if (rule.status != null && !(RULE_STATUSES as readonly string[]).includes(rule.status)) {
      fail(at, `unknown status ${rule.status}`);
    }
    if (!(PUBLICATION_STATUSES as readonly string[]).includes(rule.publication_status)) {
      fail(at, `unknown publication_status ${rule.publication_status}`);
    }
    // High-impact rules must cite a source; this is the gate the goal calls for.
    if (rule.supersedes_rule_id != null) {
      if (rule.supersedes_rule_id === rule.id) fail(at, "a rule cannot supersede itself");
      else if (!ruleIds.has(rule.supersedes_rule_id))
        fail(at, `rule supersedes unknown rule ${rule.supersedes_rule_id}`);
    }
    if (!isNonEmptyString(rule.source_id))
      fail(at, "rule must cite a source_id before publication");
    else if (!sourceIds.has(rule.source_id))
      fail(at, `rule cites unknown source ${rule.source_id}`);
    if (rule.effective_from != null && !isIso(rule.effective_from))
      fail(at, "effective_from must be an ISO date");
    if (rule.effective_to != null && !isIso(rule.effective_to))
      fail(at, "effective_to must be an ISO date");
    // An `allowed` rule that carries obligations would publish as an unconditional
    // yes: the engine only evaluates conditions on `conditional` rules. Authoring it
    // as `conditional` is the only way the condition actually gets evaluated.
    const obligations = (rule.conditions ?? [])
      .map((condition) => condition.condition_type)
      .filter((type) => OBLIGATION_CONDITION_TYPES.has(type));
    if (rule.effect === "allowed" && obligations.length > 0) {
      fail(
        at,
        `an "allowed" rule carries obligation conditions (${obligations.join(", ")}); author it as "conditional" so the condition is evaluated`,
      );
    }
    for (const [index, condition] of (rule.conditions ?? []).entries()) {
      if (!isNonEmptyString(condition.condition_type))
        fail(at, `condition[${index}] needs condition_type`);
    }
    report.stats.rules += 1;
  }

  const realityIds = new Set<string>();
  for (const reality of dataset.reality) {
    const at = `cities/${cityId}/reality/${reality.reality_id}`;
    if (realityIds.has(reality.reality_id)) fail(at, "duplicate reality_id");
    realityIds.add(reality.reality_id);
    if (!placeIds.has(reality.place_id))
      fail(at, `reality references unknown place ${reality.place_id}`);
    if (reality.zone_id != null && !zoneIds.has(reality.zone_id))
      fail(at, "reality references unknown zone");
    if (!isIso(reality.observed_at)) fail(at, "observed_at is required (no undated observations)");
    if (!isIso(reality.submitted_at)) fail(at, "submitted_at is required");
    if (reality.source_id != null && !sourceIds.has(reality.source_id)) {
      fail(at, `reality cites unknown source ${reality.source_id}`);
    }
    if (reality.contradicts_rule_id != null && !ruleIds.has(reality.contradicts_rule_id)) {
      fail(at, `observation contradicts unknown rule ${reality.contradicts_rule_id}`);
    }
    if (reality.publishable && reality.source_id == null) {
      fail(at, "a publishable reality record must cite a source");
    }
    report.stats.reality += 1;
  }

  for (const facility of dataset.facilities) {
    const at = `cities/${cityId}/facilities/${facility.facility_id}`;
    if (!placeIds.has(facility.place_id))
      fail(at, `facility references unknown place ${facility.place_id}`);
    if (facility.zone_id != null && !zoneIds.has(facility.zone_id))
      fail(at, "facility references unknown zone");
  }

  for (const media of dataset.media ?? []) {
    const at = `cities/${cityId}/media/${media.media_id}`;
    if (!isNonEmptyString(media.media_id)) fail(at, "media_id is required");
    if (!placeIds.has(media.place_id)) fail(at, `media references unknown place ${media.place_id}`);
    if (media.media_type !== "image" && media.media_type !== "video")
      fail(at, "media_type must be image or video");
    if (!(MEDIA_ROLES as readonly string[]).includes(media.role))
      fail(at, `media role must be one of ${MEDIA_ROLES.join(", ")}`);
    if (!(MEDIA_TARGETS as readonly string[]).includes(media.target_type))
      fail(at, `media target_type must be one of ${MEDIA_TARGETS.join(", ")}`);
    if (media.role === "cover" && media.target_type !== "place")
      fail(at, "a cover belongs to the place itself, never to a single claim");
    if (media.role === "evidence" && media.target_type === "place")
      fail(at, "evidence must target the rule or observation it documents");
    if (media.target_type === "rule" && !ruleIds.has(media.target_id))
      fail(at, `media targets unknown rule ${media.target_id}`);
    if (media.target_type === "observation" && !realityIds.has(media.target_id))
      fail(at, `media targets unknown observation ${media.target_id}`);
    if (media.media_type === "video" && !isNonEmptyString(media.poster_url))
      fail(at, "a video needs a poster_url so lists never show an empty frame");
    if (media.captured_at != null && !isIso(media.captured_at))
      fail(at, "media captured_at must be an ISO timestamp when present");
    // The whole point of this field: no rights grant, no publication.
    if (!(MEDIA_RIGHTS as readonly string[]).includes(media.rights)) {
      fail(at, `media rights must be one of ${MEDIA_RIGHTS.join(", ")}`);
    }
    // An open licence is a promise to the author, not a way to skip permission: the
    // credit and the licence link are published or the image is not published.
    if (media.rights === "open_license") {
      if (!isNonEmptyString(media.license)) fail(at, "open_license media must name the licence");
      const licenceUrl = media.license_url ?? "";
      if (!isNonEmptyString(licenceUrl) || !/^https?:\/\//.test(licenceUrl))
        fail(at, "open_license media must link the licence terms");
      if (!isNonEmptyString(media.attribution))
        fail(at, "open_license media must carry the attribution the licence requires");
    }
    if (!isNonEmptyString(media.reviewer) || !isIso(media.reviewed_at)) {
      fail(at, "a media item must name its reviewer and reviewed_at before publication");
    }
    if (!isNonEmptyString(media.source_id) || !sourceIds.has(media.source_id)) {
      fail(at, "media must cite a known source_id");
    }
    if (!isNonEmptyString(media.caption))
      fail(at, "media caption is required (no anonymous imagery)");
    const external = media.url.startsWith("http://") || media.url.startsWith("https://");
    if (!external && !/^media\/[A-Za-z0-9._-]+$/.test(media.url)) {
      fail(at, "media url must be https or a bundled media/<file> path");
    }
    if (/dianping|meituan|xiaohongshu|weibo/.test(media.url)) {
      fail(at, "third-party platform imagery must not be republished; link to the source instead");
    }
    if (media.poster_url != null) {
      const posterExternal =
        media.poster_url.startsWith("http://") || media.poster_url.startsWith("https://");
      if (!posterExternal && !/^media\/[A-Za-z0-9._-]+$/.test(media.poster_url)) {
        fail(at, "poster_url must be https or a bundled media/<file> path");
      }
      if (/dianping|meituan|xiaohongshu|weibo/.test(media.poster_url)) {
        fail(
          at,
          "third-party platform imagery must not be republished; link to the source instead",
        );
      }
    }
  }

  // More than one cover per place makes "the header image" a lie about importance.
  const coverByPlace = new Map<string, string>();
  for (const media of dataset.media ?? []) {
    if (media.role !== "cover") continue;
    const existing = coverByPlace.get(media.place_id);
    if (existing) {
      fail(
        `cities/${cityId}/media/${media.media_id}`,
        `place ${media.place_id} already has cover ${existing}; one header image only`,
      );
    }
    coverByPlace.set(media.place_id, media.media_id);
  }

  for (const statement of dataset.operator_statements ?? []) {
    const at = `cities/${cityId}/operator-statements/${statement.statement_id}`;
    if (!placeIds.has(statement.place_id))
      fail(at, `operator statement references unknown place ${statement.place_id}`);
    if (!isNonEmptyString(statement.statement))
      fail(at, "an operator statement must say something");
    if (!isNonEmptyString(statement.claimant))
      fail(at, "an operator statement must name who speaks");
    if (!isNonEmptyString(statement.decided_by) || !isIso(statement.decided_at)) {
      fail(at, "an operator statement must be published under a decision");
    }
  }

  const mediaIds = new Set((dataset.media ?? []).map((item) => item.media_id));
  for (const dispute of dataset.disputes ?? []) {
    const at = `cities/${cityId}/disputes/${dispute.dispute_id}`;
    if (!placeIds.has(dispute.place_id))
      fail(at, `dispute references unknown place ${dispute.place_id}`);
    if (!(DISPUTE_STATUSES as readonly string[]).includes(dispute.status))
      fail(at, `dispute status must be one of ${DISPUTE_STATUSES.join(", ")}`);
    if (!(DISPUTE_REASONS as readonly string[]).includes(dispute.reason_code))
      fail(at, `dispute reason must be one of ${DISPUTE_REASONS.join(", ")}`);
    if (!isNonEmptyString(dispute.statement)) fail(at, "a dispute must state its grounds");
    if (dispute.status !== "withdrawn" && !isNonEmptyString(dispute.filed_by))
      fail(at, "a live dispute must name who filed it");
    const known =
      dispute.subject_type === "rule"
        ? ruleIds.has(dispute.subject_id)
        : dispute.subject_type === "observation"
          ? realityIds.has(dispute.subject_id)
          : dispute.subject_type === "media"
            ? mediaIds.has(dispute.subject_id)
            : placeIds.has(dispute.subject_id);
    if (!known) fail(at, `dispute targets unknown ${dispute.subject_type} ${dispute.subject_id}`);
  }

  for (const evidence of dataset.evidence) {
    const at = `cities/${cityId}/evidence/${evidence.evidence_id}`;
    if (!sourceIds.has(evidence.source_id))
      fail(at, `evidence references unknown source ${evidence.source_id}`);
    if (evidence.rule_id != null && !ruleIds.has(evidence.rule_id))
      fail(at, "evidence references unknown rule");
    if (evidence.reality_id != null && !realityIds.has(evidence.reality_id)) {
      fail(at, "evidence references unknown reality record");
    }
    if (!isIso(evidence.captured_at)) fail(at, "captured_at must be an ISO date");
  }

  report.stats.cities += 1;
}

export function validateBundle(
  manifest: PublicManifest,
  cities: Record<string, Omit<CityDataset, "city_id" | "search_index">>,
  indexes: Record<string, SearchIndex>,
): ValidationReport {
  const report: ValidationReport = {
    errors: [],
    warnings: [],
    stats: {
      cities: 0,
      places: 0,
      rules: 0,
      reality: 0,
      sources: 0,
      places_with_coordinates: 0,
      places_without_coordinates: 0,
    },
  };
  const fail = (path: string, message: string) => report.errors.push({ path, message });

  if (manifest.schema_version !== PUBLIC_SCHEMA_VERSION) {
    fail(
      "manifest.schema_version",
      `expected ${PUBLIC_SCHEMA_VERSION}, got ${manifest.schema_version}`,
    );
  }
  if (!isNonEmptyString(manifest.dataset_version)) fail("manifest.dataset_version", "required");
  if (!isIso(manifest.published_at)) fail("manifest.published_at", "must be an ISO date");
  if (!(PUBLICATION_STATUSES as readonly string[]).includes(manifest.publication_status)) {
    fail("manifest.publication_status", "unknown status");
  }

  const declared = new Set(manifest.supported_cities.map((city) => city.city_id));
  for (const cityId of Object.keys(cities)) {
    if (!declared.has(cityId))
      fail(`cities/${cityId}`, "city present in bundle but not declared in manifest");
    validateCityDataset(cityId, cities[cityId], report);

    const index = indexes[cityId];
    if (!index) {
      fail(`cities/${cityId}/search-index.json`, "missing search index");
    } else {
      const indexed = new Set(index.entries.map((entry) => entry.place_id));
      for (const place of cities[cityId].places) {
        if (!indexed.has(place.place_id))
          fail(`cities/${cityId}/search-index.json`, `place ${place.place_id} is not indexed`);
      }
    }
  }
  for (const city of manifest.supported_cities) {
    if (!(city.city_id in cities))
      fail(`manifest.supported_cities/${city.city_id}`, "declared city has no files");
  }

  // Redirects and tombstones must point at something the bundle knows about.
  const allPlaces = new Set<string>();
  for (const dataset of Object.values(cities)) {
    for (const place of dataset.places) allPlaces.add(place.place_id);
  }
  for (const [from, to] of Object.entries(manifest.redirects)) {
    if (!allPlaces.has(to))
      fail(`manifest.redirects.${from}`, `redirect target ${to} is not a published place`);
  }

  for (const error of scanForbiddenKeys({ manifest, cities })) report.errors.push(error);

  if (manifest.publication_status === "development_fixture") {
    report.warnings.push({
      path: "manifest.publication_status",
      message: "DEVELOPMENT FIXTURE — must never be presented as real public data",
    });
  }
  return report;
}

export function assertValidBundle(
  manifest: PublicManifest,
  cities: Record<string, Omit<CityDataset, "city_id" | "search_index">>,
  indexes: Record<string, SearchIndex>,
): ValidationReport {
  const report = validateBundle(manifest, cities, indexes);
  if (report.errors.length > 0) {
    const detail = report.errors.map((error) => `  - ${error.path}: ${error.message}`).join("\n");
    throw new Error(
      `public dataset failed validation (${report.errors.length} errors):\n${detail}`,
    );
  }
  return report;
}

export type {
  CityDataset,
  EvidenceRecord,
  FacilityRecord,
  PlaceRecord,
  RealityRecord,
  RuleRecord,
  SourceRecord,
  ZoneRecord,
};
