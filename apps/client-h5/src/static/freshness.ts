/**
 * Age of the evidence behind a conclusion.
 *
 * Freshness is an annotation, never a verdict: an old verification date makes a
 * rule worth double-checking, it does not turn ALLOWED into PROHIBITED or vice
 * versa, and it must never be used to silently invent an up-to-date rule.
 */
export const FRESH_DAYS = 180;
export const AGING_DAYS = 365;

export type FreshnessLevel = "fresh" | "aging" | "stale" | "unknown";

export interface FreshnessInfo {
  verifiedAt: string | null;
  days: number | null;
  level: FreshnessLevel;
  text: string;
}

/** Whole days between an ISO timestamp and now; null when the date is absent/invalid. */
export function daysSince(iso: string | null, now: Date = new Date()): number | null {
  if (!iso) return null;
  const time = Date.parse(iso);
  if (!Number.isFinite(time)) return null;
  return Math.max(0, Math.floor((now.getTime() - time) / 86_400_000));
}

export function describeFreshness(
  verifiedAt: string | null,
  now: Date = new Date(),
): FreshnessInfo {
  const days = daysSince(verifiedAt, now);
  const level: FreshnessLevel =
    days === null
      ? "unknown"
      : days <= FRESH_DAYS
        ? "fresh"
        : days <= AGING_DAYS
          ? "aging"
          : "stale";
  const text =
    days === null
      ? "核验日期未记录"
      : `距今 ${days} 天` +
        (level === "stale" ? "，建议向管理方确认" : level === "aging" ? "，时效需留意" : "");
  return { verifiedAt, days, level, text };
}

/**
 * The oldest verification date among the rules governing one conclusion.
 * A chain is only as fresh as its least recently checked link; taking the newest
 * date would hide a stale governing rule behind a recently touched sibling.
 */
export function oldestVerification(
  rules: { last_verified_at?: string | null }[],
  now: Date = new Date(),
): FreshnessInfo {
  const dates = rules
    .map((rule) => rule.last_verified_at ?? null)
    .filter((value): value is string => Boolean(value) && Number.isFinite(Date.parse(value!)))
    .sort();
  return describeFreshness(dates[0] ?? null, now);
}
