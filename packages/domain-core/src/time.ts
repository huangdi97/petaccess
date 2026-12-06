/**
 * Wall-clock time handling for the deterministic evaluator.
 *
 * Every timestamp in the domain is an ISO-8601 string. The engine compares
 * *wall-clock* values and ignores zone offsets — the same semantics as
 * `datetime.fromisoformat(...)` on a naive datetime in the Python engine.
 *
 * Why not `Date`-based instants: a rule that says "prohibited 22:00–02:00" is
 * evaluated against the place's local clock, and a browser in another timezone
 * must not silently shift the verdict. Making wall-clock explicit removes the
 * timezone from the trust boundary instead of hiding it.
 */

export interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  /** 0 = Monday … 6 = Sunday, matching Python's `datetime.weekday()`. */
  weekday: number;
  /** Total minutes since local midnight. */
  minutesOfDay: number;
  /** `YYYYMMDDHHMMSS` — monotone for comparison, stable across platforms. */
  sortKey: number;
}

const ISO_PATTERN = /^(\d{4})-(\d{2})-(\d{2})(?:[T ](\d{2}):(\d{2})(?::(\d{2}))?)?/;

export function parseWallClock(value: string | Date): WallClock {
  if (value instanceof Date) {
    return fromParts(
      value.getUTCFullYear(),
      value.getUTCMonth() + 1,
      value.getUTCDate(),
      value.getUTCHours(),
      value.getUTCMinutes(),
      value.getUTCSeconds(),
    );
  }
  const match = ISO_PATTERN.exec(value ?? "");
  if (!match) {
    throw new Error(`not an ISO-8601 timestamp: ${JSON.stringify(value)}`);
  }
  return fromParts(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    Number(match[4] ?? 0),
    Number(match[5] ?? 0),
    Number(match[6] ?? 0),
  );
}

function fromParts(
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
  second: number,
): WallClock {
  // Day-of-week without a Date object: days since the epoch, then a shift so
  // that 1970-01-01 (a Thursday) maps to python's 3.
  const days = daysSinceEpoch(year, month, day);
  const weekday = (((days + 3) % 7) + 7) % 7;
  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    weekday,
    minutesOfDay: hour * 60 + minute,
    sortKey: year * 1e10 + month * 1e8 + day * 1e6 + hour * 1e4 + minute * 1e2 + second,
  };
}

function daysSinceEpoch(year: number, month: number, day: number): number {
  // Howard Hinnant's civil-from-days inverse; integer maths only.
  const y = month <= 2 ? year - 1 : year;
  const era = Math.floor(y / 400);
  const yoe = y - era * 400;
  const mp = (month + 9) % 12;
  const doy = Math.floor((153 * mp + 2) / 5) + day - 1;
  const doe = yoe * 365 + Math.floor(yoe / 4) - Math.floor(yoe / 100) + doy;
  return era * 146097 + doe - 719468;
}

/** Compare two ISO timestamps on the wall clock. `null` means "unbounded". */
export function compareWallClock(
  a: string | null | undefined,
  b: string | null | undefined,
): number {
  if (a == null && b == null) return 0;
  if (a == null) return -1;
  if (b == null) return 1;
  return parseWallClock(a).sortKey - parseWallClock(b).sortKey;
}

/** True when `value` is at or before `now` on the wall clock. */
export function isNotAfter(value: string | null | undefined, now: string): boolean {
  return compareWallClock(value, now) <= 0;
}

/** True when `value` is after `now` on the wall clock. */
export function isAfter(value: string | null | undefined, now: string): boolean {
  return compareWallClock(value, now) > 0;
}

/** ISO-8601 for "now", in the UTC zone, second precision. */
export function nowIso(clock?: () => Date): string {
  const date = clock ? clock() : new Date();
  return new Date(Math.floor(date.getTime() / 1000) * 1000).toISOString().replace(/\.\d{3}Z$/, "Z");
}
