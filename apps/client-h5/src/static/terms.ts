/**
 * Terms acceptance is a fact with a version and a timestamp, not a checkbox that
 * disappears on reload. It travels with the submission package, so a reviewer can
 * see what the submitter actually agreed to.
 */
export const TERMS_VERSION = "2026-12-07";

const KEY = "petaccess.terms.accepted";

export interface TermsAcceptance {
  version: string;
  accepted_at: string;
}

export function readTermsAcceptance(): TermsAcceptance | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as TermsAcceptance;
    if (parsed.version !== TERMS_VERSION) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function acceptTerms(): TermsAcceptance {
  const acceptance = { version: TERMS_VERSION, accepted_at: new Date().toISOString() };
  try {
    localStorage.setItem(KEY, JSON.stringify(acceptance));
  } catch {
    // storage unavailable: the acceptance still holds for this session
  }
  return acceptance;
}
