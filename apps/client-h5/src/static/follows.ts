/**
 * 关注 — followed places, kept in this browser only.
 *
 * The prototype's 关注动态 says: 在场所详情点关注，可在此查看最新现场。仅在本机展示。
 * A follow is not a favorite: 收藏 is "keep it handy", 关注 is "tell me when new
 * on-site records land". Both live on this device and never reach a server.
 */
import { ref } from "vue";

const KEY = "pa.follow";

function read(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(parsed) ? parsed.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export const followedPlaces = ref<string[]>(read());

export function isFollowed(placeId: string): boolean {
  return followedPlaces.value.includes(placeId);
}

export function toggleFollow(placeId: string): boolean {
  const next = isFollowed(placeId)
    ? followedPlaces.value.filter((id) => id !== placeId)
    : [...followedPlaces.value, placeId];
  followedPlaces.value = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or disabled: the in-memory list still reflects the tap */
  }
  return next.includes(placeId);
}
