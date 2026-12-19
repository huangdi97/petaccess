import type { PlaceRecord } from "@petaccess/static-data";

// This adapter draws illustrative points for fictional fixtures only.
export interface MapProvider {
  project(places: PlaceRecord[]): { place: PlaceRecord; x: number; y: number }[];
}
export const demoMap: MapProvider = {
  project(places) {
    const points = places.flatMap((place) =>
      place.city_id === "demo" &&
      place.location &&
      place.coordinate_source === "development_fixture"
        ? [{ place, ...place.location }]
        : [],
    );
    const lats = points.map((p) => p.lat),
      lngs = points.map((p) => p.lng);
    const south = Math.min(...lats),
      north = Math.max(...lats),
      west = Math.min(...lngs),
      east = Math.max(...lngs);
    return points.map(({ place, lat, lng }) => ({
      place,
      x: east === west ? 50 : 18 + (64 * (lng - west)) / (east - west),
      y: south === north ? 50 : 20 + (54 * (north - lat)) / (north - south),
    }));
  },
};
