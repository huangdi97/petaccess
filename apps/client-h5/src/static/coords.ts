/**
 * Coordinate systems, in one place and with no dependencies.
 *
 * Chinese street maps (高德 / 腾讯) speak GCJ-02. A dataset may hold WGS-84, which is
 * what GPS and OpenStreetMap produce. Mixing the two shifts a marker by 300-600m,
 * which on a 1:2000 map is the wrong building entirely — so the conversion lives
 * here, is pure, and is applied at exactly one boundary: when coordinates leave the
 * dataset and enter a map provider.
 */

export type LatLng = { lat: number; lng: number };

const A = 6378245.0;
const EE = 0.00669342162296594323;

/** Roughly mainland China: outside this box, GCJ-02 is not applied at all. */
export function outOfChina({ lat, lng }: LatLng): boolean {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

function transformLat(x: number, y: number): number {
  let ret = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(y * Math.PI) + 40.0 * Math.sin((y / 3.0) * Math.PI)) * 2.0) / 3.0;
  ret +=
    ((160.0 * Math.sin((y / 12.0) * Math.PI) + 320 * Math.sin((y * Math.PI) / 30.0)) * 2.0) / 3.0;
  return ret;
}

function transformLng(x: number, y: number): number {
  let ret = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  ret += ((20.0 * Math.sin(6.0 * x * Math.PI) + 20.0 * Math.sin(2.0 * x * Math.PI)) * 2.0) / 3.0;
  ret += ((20.0 * Math.sin(x * Math.PI) + 40.0 * Math.sin((x / 3.0) * Math.PI)) * 2.0) / 3.0;
  ret +=
    ((150.0 * Math.sin((x / 12.0) * Math.PI) + 300.0 * Math.sin((x / 30.0) * Math.PI)) * 2.0) / 3.0;
  return ret;
}

/** WGS-84 → GCJ-02: what a GPS reading looks like on a 高德 / 腾讯 map. */
export function wgs84ToGcj02(point: LatLng): LatLng {
  if (outOfChina(point)) return { lat: point.lat, lng: point.lng };
  const dLat = transformLat(point.lng - 105.0, point.lat - 35.0);
  const dLng = transformLng(point.lng - 105.0, point.lat - 35.0);
  const radLat = (point.lat / 180.0) * Math.PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  return {
    lat: point.lat + (dLat * 180.0) / (((A * (1 - EE)) / (magic * sqrtMagic)) * Math.PI),
    lng: point.lng + (dLng * 180.0) / ((A / sqrtMagic) * Math.cos(radLat) * Math.PI),
  };
}

/**
 * GCJ-02 → WGS-84. There is no closed form, so this subtracts the forward error
 * once and then again: two passes land within a few centimetres of the truth,
 * which is far below anything a tile can show.
 */
export function gcj02ToWgs84(point: LatLng): LatLng {
  if (outOfChina(point)) return { lat: point.lat, lng: point.lng };
  let estimate = { ...point };
  for (let pass = 0; pass < 2; pass += 1) {
    const forward = wgs84ToGcj02(estimate);
    estimate = {
      lat: estimate.lat + (point.lat - forward.lat),
      lng: estimate.lng + (point.lng - forward.lng),
    };
  }
  return estimate;
}

/** Which datum the dataset stores. Anything unknown is treated as WGS-84. */
export type Datum = "wgs84" | "gcj02";

/** Convert dataset coordinates into the provider's GCJ-02, once, at the boundary. */
export function toProviderDatum(point: LatLng, datum: Datum): LatLng {
  return datum === "gcj02" ? { lat: point.lat, lng: point.lng } : wgs84ToGcj02(point);
}
