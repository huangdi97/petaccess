/**
 * Location, used and discarded. The visitor's position lives in this module for
 * the current screen only: it is never stored, never sent, and never written into
 * the personal data the app keeps.
 */
import { ref } from "vue";

export const origin = ref<{ lat: number; lng: number } | null>(null);
export const locating = ref(false);
export const locationNote = ref<string | null>(null);

export function distanceKm(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): number {
  const rad = Math.PI / 180;
  const dLat = (to.lat - from.lat) * rad;
  const dLng = (to.lng - from.lng) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(from.lat * rad) * Math.cos(to.lat * rad) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(a)) * 10) / 10;
}

export function distanceFor(place: {
  location?: { lat: number; lng: number } | null;
}): number | null {
  if (!origin.value || !place.location) return null;
  return distanceKm(origin.value, place.location);
}

/** Ask once; on refusal the app keeps working, just without distance. */
export function locate(): void {
  if (typeof navigator === "undefined" || !navigator.geolocation) {
    locationNote.value = "这个浏览器不支持定位，可以手动选择城市与区域。";
    return;
  }
  locating.value = true;
  navigator.geolocation.getCurrentPosition(
    (position) => {
      origin.value = { lat: position.coords.latitude, lng: position.coords.longitude };
      locating.value = false;
      locationNote.value = "已按当前位置排序。坐标只用在这一屏，不保存。";
    },
    () => {
      locating.value = false;
      locationNote.value = "没有拿到位置权限，仍可按行政区浏览。";
    },
    { timeout: 8000, maximumAge: 60000 },
  );
}
