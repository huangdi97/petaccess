/**
 * Local search over a published city dataset.
 *
 * Ranking follows the product order in the R1 master goal §12: exact name, exact
 * branch, alias, city/administrative area, relevance, then distance only when a
 * real coordinate exists. It never ranks by how many animals were seen — a
 * public "good/bad place" ordering is a product boundary, not an oversight.
 */
import type { PlaceRecord, SearchIndex, SearchIndexEntry } from "./types.ts";

export type SearchReason = "ok" | "no_match" | "empty_query" | "city_not_loaded";

export interface SearchFilters {
  cityId?: string | null;
  category?: string | null;
  administrativeAreaId?: string | null;
  /** Only places that have at least one published rule. */
  hasRules?: boolean | null;
}

export interface PlaceSearchHit {
  place_id: string;
  score: number;
  matched_on: "name" | "alias" | "brand" | "area" | "category" | "address" | "partial";
  /** Straight-line metres, only when both coordinates are real. */
  distance_m: number | null;
}

export interface PlaceSearchResult {
  hits: PlaceSearchHit[];
  reason: SearchReason;
}

/** Case/punctuation-insensitive form used for every comparison. */
export function normalizeText(value: string): string {
  return (value ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\u3000]+/g, "")
    .replace(/[.,，。、·・:：;；!！?？'"“”‘’()（）\[\]【】{}<>《》\-_/\\|+*&^%$#@~`]/g, "");
}

export function buildSearchIndex(places: PlaceRecord[]): SearchIndex {
  const entries: SearchIndexEntry[] = places.map((place) => {
    const terms = new Set<string>();
    for (const value of [place.display_name, ...(place.aliases ?? []), ...(place.pinyin ?? [])]) {
      const normalized = normalizeText(value);
      if (normalized) terms.add(normalized);
    }
    if (place.brand_name) {
      const normalized = normalizeText(place.brand_name);
      if (normalized) terms.add(normalized);
    }
    if (place.address) {
      const normalized = normalizeText(place.address);
      if (normalized) terms.add(normalized);
    }
    if (place.administrative_area_name) {
      const normalized = normalizeText(place.administrative_area_name);
      if (normalized) terms.add(normalized);
    }
    return {
      place_id: place.place_id,
      city_id: place.city_id,
      category: place.category,
      administrative_area_id: place.administrative_area_id,
      terms: [...terms],
      name: normalizeText(place.display_name),
      brand_name: place.brand_name ? normalizeText(place.brand_name) : null,
    };
  });
  return { index_version: "petaccess-search/1", entries };
}

function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const radius = 6371000;
  const toRad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * radius * Math.asin(Math.min(1, Math.sqrt(h))));
}

export interface SearchInput {
  index: SearchIndex;
  places: PlaceRecord[];
  text: string;
  filters?: SearchFilters;
  /** Only used when the caller has a real, user-supplied coordinate. */
  near?: { lat: number; lng: number } | null;
  placeIdsWithRules?: Set<string>;
}

export function searchPlaces(input: SearchInput): PlaceSearchResult {
  const text = normalizeText(input.text ?? "");
  const filters = input.filters ?? {};
  const placesById = new Map(input.places.map((place) => [place.place_id, place]));

  const candidates = input.index.entries.filter((entry) => {
    if (filters.cityId && entry.city_id !== filters.cityId) return false;
    if (filters.category && entry.category !== filters.category) return false;
    if (
      filters.administrativeAreaId &&
      entry.administrative_area_id !== filters.administrativeAreaId
    )
      return false;
    if (filters.hasRules && input.placeIdsWithRules && !input.placeIdsWithRules.has(entry.place_id))
      return false;
    return true;
  });

  if (input.places.length === 0) return { hits: [], reason: "city_not_loaded" };
  if (text.length === 0) {
    // Browsing is a first-class task: no query means "list what exists".
    const hits = candidates
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name, "zh-Hans-CN"))
      .map((entry) => ({
        place_id: entry.place_id,
        score: 0,
        matched_on: "partial" as const,
        distance_m: null,
      }));
    return { hits, reason: hits.length > 0 ? "ok" : "city_not_loaded" };
  }

  const hits: PlaceSearchHit[] = [];
  for (const entry of candidates) {
    const place = placesById.get(entry.place_id);
    if (!place) continue;
    let score = 0;
    let matchedOn: PlaceSearchHit["matched_on"] = "partial";

    const aliasTerms = (place.aliases ?? []).map(normalizeText);
    if (entry.name === text) {
      score = 1000;
      matchedOn = "name";
    } else if (aliasTerms.includes(text)) {
      score = 900;
      matchedOn = "alias";
    } else if (entry.brand_name === text) {
      score = 800;
      matchedOn = "brand";
    } else if (entry.name.startsWith(text)) {
      score = 700;
      matchedOn = "name";
    } else if (entry.name.includes(text) || aliasTerms.some((alias) => alias.includes(text))) {
      score = 600;
      matchedOn = "alias";
    } else if ((entry.brand_name ?? "").length > 0 && (entry.brand_name ?? "").includes(text)) {
      score = 500;
      matchedOn = "brand";
    } else if (normalizeText(place.administrative_area_name ?? "").includes(text)) {
      score = 400;
      matchedOn = "area";
    } else if (normalizeText(place.category).includes(text)) {
      score = 300;
      matchedOn = "category";
    } else if (normalizeText(place.address ?? "").includes(text)) {
      score = 250;
      matchedOn = "address";
    } else if (entry.terms.some((term) => term.includes(text))) {
      score = 200;
      matchedOn = "partial";
    } else {
      continue;
    }

    if (filters.cityId && place.city_id === filters.cityId) score += 20;
    if (
      filters.administrativeAreaId &&
      place.administrative_area_id === filters.administrativeAreaId
    )
      score += 10;

    const distance =
      input.near && place.location ? distanceMeters(input.near, place.location) : null;
    // Distance never outranks a better textual match; it only breaks ties.
    if (distance != null) score += Math.max(0, 5 - Math.min(5, Math.floor(distance / 1000)));

    hits.push({ place_id: entry.place_id, score, matched_on: matchedOn, distance_m: distance });
  }

  hits.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (a.distance_m != null && b.distance_m != null && a.distance_m !== b.distance_m) {
      return a.distance_m - b.distance_m;
    }
    return a.place_id.localeCompare(b.place_id);
  });

  return { hits, reason: hits.length > 0 ? "ok" : "no_match" };
}
