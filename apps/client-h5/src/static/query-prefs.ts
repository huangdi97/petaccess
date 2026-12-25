/**
 * Non-sensitive query preferences that outlive a page reload.
 *
 * These are deliberately NOT part of the personal-data snapshot: they describe
 * how a person is reading public facts (which animal, which action, how many),
 * not who they are. Keeping them in a small localStorage entry avoids widening
 * the export/import/clear contract for something a reader would expect to stick.
 */
const KEY = "pa.query.prefs";

export interface QueryPrefs {
  animalChoice: string | null;
  action: string | null;
  count: number | null;
}

export function readQueryPrefs(): QueryPrefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { animalChoice: null, action: null, count: null };
    const parsed = JSON.parse(raw) as Partial<QueryPrefs>;
    return {
      animalChoice: typeof parsed.animalChoice === "string" ? parsed.animalChoice : null,
      action: typeof parsed.action === "string" ? parsed.action : null,
      count: typeof parsed.count === "number" ? parsed.count : null,
    };
  } catch {
    return { animalChoice: null, action: null, count: null };
  }
}

export function writeQueryPrefs(prefs: QueryPrefs): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // Private browsing or a full quota: the query still works for this page.
  }
}
