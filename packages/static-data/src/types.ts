/**
 * The public data contract — the publishable projection of the existing domain.
 *
 * A static dataset is NOT a second business model. It is `Place`/`Zone`/`Rule`/
 * `Reality`/`Source`/`Evidence` projected onto the fields that may legally be
 * published, with provenance attached so an offline answer can still cite.
 *
 * Two rules this file exists to enforce:
 * - No private data, ever: the field list is a whitelist, not a blacklist.
 * - A place without a sourced coordinate publishes `location: null`. A plausible
 *   invented latitude/longitude would be a fabricated fact about a real street.
 */
import type { Rule as DomainRule } from "../../domain-core/src/types.ts";

export const PUBLIC_SCHEMA_VERSION = "petaccess-public/1";
export const SEARCH_INDEX_VERSION = "petaccess-search/1";

export const PUBLICATION_STATUSES = ["reviewed", "development_fixture"] as const;
export type PublicationStatus = (typeof PUBLICATION_STATUSES)[number];

export const PLACE_LIFECYCLE = ["open", "closed", "relocated", "renamed", "merged"] as const;
export type PlaceLifecycle = (typeof PLACE_LIFECYCLE)[number];

export const CATEGORIES = [
  "restaurant",
  "mall",
  "park",
  "transit",
  "culture",
  "grocery",
  "hotel",
  "other",
] as const;
export type PlaceCategory = (typeof CATEGORIES)[number];

export interface CitySummary {
  city_id: string;
  display_name: string;
  place_count: number;
  rule_count: number;
  reality_count: number;
  updated_at: string;
}

export interface ManifestFile {
  /** Path relative to the bundle root, e.g. "cities/beijing/places.json". */
  path: string;
  city_id: string;
  bytes: number;
  sha256: string;
}

export interface PublicManifest {
  schema_version: string;
  dataset_version: string;
  published_at: string;
  minimum_client_version: string;
  publication_status: PublicationStatus;
  source_commit: string | null;
  supported_cities: CitySummary[];
  coverage_statistics: {
    cities: number;
    places: number;
    rules: number;
    reality_records: number;
    sources: number;
    places_with_coordinates: number;
    places_without_coordinates: number;
  };
  files: ManifestFile[];
  redirects: Record<string, string>;
  tombstones: string[];
}

export interface PlaceLocation {
  lat: number;
  lng: number;
}

export interface PlaceRecord {
  place_id: string;
  display_name: string;
  aliases: string[];
  brand_id: string | null;
  brand_name: string | null;
  city_id: string;
  administrative_area_id: string | null;
  administrative_area_name: string | null;
  category: PlaceCategory | string;
  address: string | null;
  /** Free-text opening hours, only when a source states them. */
  opening_hours?: string | null;
  location: PlaceLocation | null;
  /** Where the coordinate came from. Required whenever `location` is present. */
  coordinate_source: string | null;
  lifecycle_status: PlaceLifecycle | string;
  updated_at: string;
  /** Optional pinyin/romanised forms, indexed when the maintainer supplies them. */
  pinyin: string[];
}

export interface ZoneRecord {
  zone_id: string;
  place_id: string;
  display_name: string;
  zone_type: string;
  notes: string | null;
}

/** A published rule: the domain rule plus the publication facts around it. */
export interface RuleRecord extends Omit<DomainRule, "conditions"> {
  place_id: string;
  conditions: DomainRule["conditions"];
  source_id: string;
  last_verified_at: string | null;
  publication_status: PublicationStatus;
}

export interface RealityRecord {
  reality_id: string;
  place_id: string;
  zone_id: string | null;
  fact_type: string;
  observed_at: string;
  submitted_at: string;
  verified_at: string | null;
  source_id: string | null;
  publishable: boolean;
  /** Derived, but published so two clients cannot disagree about staleness. */
  freshness: "fresh" | "aging" | "stale";
  /**
   * Set when this observation contradicts a published rule - the sign says one
   * thing, the ground says another. A contradiction is a finding, not an error:
   * it is the only way the product can admit that a rule and reality disagree.
   */
  contradicts_rule_id: string | null;
  summary: string;
}

export interface FacilityRecord {
  facility_id: string;
  place_id: string;
  zone_id: string | null;
  facility_type: string;
  purpose: string;
  notes: string | null;
}

export interface SourceRecord {
  source_id: string;
  source_type: string;
  title: string;
  url: string | null;
  issuer: string | null;
  directness: string | null;
  scope: string | null;
  issued_at: string | null;
  retrieved_at: string;
  rights: string | null;
  issuer_verification: string | null;
  evidence_strength: string | null;
}

export interface EvidenceRecord {
  evidence_id: string;
  source_id: string;
  rule_id: string | null;
  reality_id: string | null;
  excerpt: string | null;
  captured_at: string;
}

/**
 * A published media item. Nothing here is decorative: an image may only appear
 * when it carries an explicit rights grant, a source and a named review, because
 * the alternative is republishing somebody else's photograph of somebody else's
 * business.
 */
export const MEDIA_RIGHTS = [
  "operator_grant",
  "contributor_grant",
  "public_domain",
  "open_license",
  "development_fixture",
] as const;
export type MediaRights = (typeof MEDIA_RIGHTS)[number];

/**
 * Why a picture exists on a place page. A cover is decoration and carries no claim;
 * evidence is attached to the rule or observation it documents and is judged as
 * evidence. Keeping them apart stops a pretty photo from reading as proof.
 */
export const MEDIA_ROLES = ["cover", "evidence"] as const;
export type MediaRole = (typeof MEDIA_ROLES)[number];

export const MEDIA_TARGETS = ["place", "rule", "observation"] as const;
export type MediaTargetType = (typeof MEDIA_TARGETS)[number];

export interface PlaceMediaRecord {
  media_id: string;
  /** Which place this media belongs to; media never floats freely. */
  place_id: string;
  /** cover = decoration for the place header; evidence = proof of one claim. */
  role: MediaRole;
  /** What the item is about: the place itself, one rule, or one observation. */
  target_type: MediaTargetType;
  target_id: string;
  /** https URL, or a path relative to the bundle (media/<file>). */
  url: string;
  media_type: "image" | "video";
  /** Video only: the still shown before playback. Without it a list shows a hole. */
  poster_url: string | null;
  /** When the picture was taken, not when we imported it. */
  captured_at: string | null;
  /** Why we are allowed to publish it. No rights grant => no publish. */
  rights: MediaRights;
  /** CC licence id when rights is open_license (e.g. "CC BY 2.0", "CC0 1.0"). */
  license: string | null;
  /** Where the licence terms live; attribution is a link, not a promise. */
  license_url: string | null;
  /** The credit line the licence obliges us to show, in the rights holder's words. */
  attribution: string | null;
  /** Human-readable caption; must not claim a quality judgement. */
  caption: string;
  source_id: string;
  reviewer: string;
  reviewed_at: string;
}

/** A challenge to one published record, filed by anyone (including the venue). */
export const DISPUTE_STATUSES = ["open", "upheld", "withdrawn"] as const;
export type DisputeStatus = (typeof DISPUTE_STATUSES)[number];

export const DISPUTE_REASONS = [
  "factually_wrong",
  "out_of_date",
  "not_this_venue",
  "unfair_characterisation",
  "rights_issue",
] as const;
export type DisputeReason = (typeof DISPUTE_REASONS)[number];

export interface DisputeRecord {
  dispute_id: string;
  place_id: string;
  subject_type: "rule" | "observation" | "media" | "place";
  subject_id: string;
  reason_code: DisputeReason;
  /** The complainant's own words, shown verbatim: we do not summarise a complaint. */
  statement: string;
  filed_by: string;
  filed_at: string;
  status: DisputeStatus;
  resolution_note: string | null;
}

/** What a claimed venue says for itself. Published only after a decision. */
export interface OperatorStatement {
  statement_id: string;
  place_id: string;
  claimant: string;
  role: string;
  statement: string;
  filed_at: string;
  decided_by: string;
  decided_at: string;
}

export interface CityDataset {
  city_id: string;
  places: PlaceRecord[];
  zones: ZoneRecord[];
  rules: RuleRecord[];
  reality: RealityRecord[];
  facilities: FacilityRecord[];
  sources: SourceRecord[];
  evidence: EvidenceRecord[];
  media: PlaceMediaRecord[];
  disputes: DisputeRecord[];
  operator_statements: OperatorStatement[];
  search_index: SearchIndex;
}

export interface SearchIndexEntry {
  place_id: string;
  city_id: string;
  category: string;
  administrative_area_id: string | null;
  /** Pre-normalised terms: display name, aliases, brand, address, pinyin. */
  terms: string[];
  name: string;
  brand_name: string | null;
}

export interface SearchIndex {
  index_version: string;
  entries: SearchIndexEntry[];
}

export interface BundleFileSet {
  manifest: PublicManifest;
  cities: Record<string, Omit<CityDataset, "city_id" | "search_index">>;
  city_indexes: Record<string, SearchIndex>;
}
