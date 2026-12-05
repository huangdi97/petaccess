/**
 * Public repository contract + the static (bundled / cacheable) implementation.
 *
 * The Web consumer and the WeChat Mini Program both depend on these interfaces,
 * never on a transport. A static bundle and a future Connected Mode API differ
 * only in the injected implementation — the views cannot tell them apart, and
 * no view is allowed to branch on "am I online".
 */
import type {
  CityDataset,
  EvidenceRecord,
  FacilityRecord,
  PlaceMediaRecord,
  PlaceRecord,
  PublicManifest,
  RealityRecord,
  RuleRecord,
  ZoneRecord,
} from "./types.ts";
import type { PlaceSearchResult, SearchFilters } from "./search.ts";
import { searchPlaces } from "./search.ts";

export interface PlaceSearchQuery {
  text: string;
  cityId?: string | null;
  category?: string | null;
  administrativeAreaId?: string | null;
  hasRules?: boolean | null;
  near?: { lat: number; lng: number } | null;
}

export interface PublicPlaceRepository {
  getManifest(): Promise<PublicManifest>;
  listCities(): Promise<PublicManifest["supported_cities"]>;
  search(query: PlaceSearchQuery): Promise<PlaceSearchResult>;
  getPlace(id: string): Promise<PlaceRecord | null>;
  getZones(placeId: string): Promise<ZoneRecord[]>;
  getRules(placeId: string): Promise<RuleRecord[]>;
  getReality(placeId: string): Promise<RealityRecord[]>;
  getFacilities(placeId: string): Promise<FacilityRecord[]>;
  getEvidence(placeId: string): Promise<EvidenceRecord[]>;
  getMedia(placeId: string): Promise<PlaceMediaRecord[]>;
  listPlaces(cityId: string): Promise<PlaceRecord[]>;
}

export interface DatasetSource {
  readManifest(): Promise<PublicManifest>;
  readCity(cityId: string): Promise<CityDataset>;
}

export interface StaticRepositoryOptions {
  /** City loaded eagerly so the first screen never waits on a fetch. */
  defaultCityId?: string | null;
}

export class StaticPublicRepository implements PublicPlaceRepository {
  readonly #source: DatasetSource;
  #manifest: PublicManifest | null = null;
  readonly #cities = new Map<string, CityDataset>();

  constructor(source: DatasetSource) {
    this.#source = source;
  }

  async getManifest(): Promise<PublicManifest> {
    if (!this.#manifest) this.#manifest = await this.#source.readManifest();
    return this.#manifest;
  }

  async listCities(): Promise<PublicManifest["supported_cities"]> {
    return (await this.getManifest()).supported_cities;
  }

  async loadCity(cityId: string): Promise<CityDataset | null> {
    const cached = this.#cities.get(cityId);
    if (cached) return cached;
    const manifest = await this.getManifest();
    if (!manifest.supported_cities.some((city) => city.city_id === cityId)) return null;
    const dataset = await this.#source.readCity(cityId);
    if (dataset.city_id !== cityId) {
      throw new Error(`dataset city mismatch: asked ${cityId}, got ${dataset.city_id}`);
    }
    this.#cities.set(cityId, dataset);
    return dataset;
  }

  #cityOf<T>(cityId: string | null | undefined, pick: (city: CityDataset) => T[]): Promise<T[]> {
    if (!cityId) return Promise.resolve([]);
    return this.loadCity(cityId).then((city) => (city ? pick(city) : []));
  }

  async listPlaces(cityId: string): Promise<PlaceRecord[]> {
    return this.#cityOf(cityId, (city) => city.places);
  }

  async search(query: PlaceSearchQuery): Promise<PlaceSearchResult> {
    const cityId = query.cityId ?? null;
    if (!cityId) {
      // Cross-city search would need every city loaded; the product loads one
      // city at a time on purpose (a phone must not parse the whole country).
      return { hits: [], reason: "city_not_loaded" };
    }
    const city = await this.loadCity(cityId);
    if (!city) return { hits: [], reason: "city_not_loaded" };
    const filters: SearchFilters = {
      cityId,
      category: query.category ?? null,
      administrativeAreaId: query.administrativeAreaId ?? null,
      hasRules: query.hasRules ?? null,
    };
    return searchPlaces({
      index: city.search_index,
      places: city.places,
      text: query.text,
      filters,
      near: query.near ?? null,
      placeIdsWithRules: new Set(city.rules.map((rule) => rule.place_id)),
    });
  }

  /** Undefined city for a place id: the caller passes the city it browsed. */
  async findPlace(placeId: string): Promise<{ place: PlaceRecord; city: CityDataset } | null> {
    const manifest = await this.getManifest();
    for (const summary of manifest.supported_cities) {
      const city = await this.loadCity(summary.city_id);
      const place = city?.places.find((candidate) => candidate.place_id === placeId);
      if (place && city) return { place, city };
    }
    return null;
  }

  async getPlace(id: string): Promise<PlaceRecord | null> {
    const found = await this.findPlace(id);
    return found?.place ?? null;
  }

  async getZones(placeId: string): Promise<ZoneRecord[]> {
    return this.#forPlace(placeId, (city) =>
      city.zones.filter((zone) => zone.place_id === placeId),
    );
  }

  async getRules(placeId: string): Promise<RuleRecord[]> {
    return this.#forPlace(placeId, (city) =>
      city.rules.filter((rule) => rule.place_id === placeId),
    );
  }

  async getReality(placeId: string): Promise<RealityRecord[]> {
    return this.#forPlace(placeId, (city) =>
      city.reality.filter((record) => record.place_id === placeId),
    );
  }

  async getFacilities(placeId: string): Promise<FacilityRecord[]> {
    return this.#forPlace(placeId, (city) =>
      city.facilities.filter((record) => record.place_id === placeId),
    );
  }

  async getMedia(placeId: string): Promise<PlaceMediaRecord[]> {
    return this.#forPlace(placeId, (city) =>
      (city.media ?? []).filter((item) => item.place_id === placeId),
    );
  }

  async getEvidence(placeId: string): Promise<EvidenceRecord[]> {
    const rules = await this.getRules(placeId);
    const ruleIds = new Set(rules.map((rule) => rule.id));
    return this.#forPlace(placeId, (city) =>
      city.evidence.filter((record) => (record.rule_id ? ruleIds.has(record.rule_id) : false)),
    );
  }

  async #forPlace<T>(placeId: string, pick: (city: CityDataset) => T[]): Promise<T[]> {
    const found = await this.findPlace(placeId);
    return found ? pick(found.city) : [];
  }
}

/** In-memory source: used by tests, the Mini Program package and dev fixtures. */
export function bundledDatasetSource(bundle: {
  manifest: PublicManifest;
  cities: Record<string, CityDataset>;
}): DatasetSource {
  return {
    async readManifest() {
      return bundle.manifest;
    },
    async readCity(cityId: string) {
      const city = bundle.cities[cityId];
      if (!city) throw new Error(`city ${cityId} is not in this bundle`);
      return city;
    },
  };
}
