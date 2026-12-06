/**
 * Summary polishing. The rule that matters is not "make it nicer": it is that a
 * rewrite may not introduce a single fact the author did not write. Anything the
 * polisher adds is a fabrication, so the guard runs after every polish and refuses
 * the result if it contains content the original did not.
 *
 * Chinese has no word boundaries, so "content" is compared as character bigrams
 * (plus Latin words); a new bigram means new content.
 */
export interface PolishResult {
  text: string;
  changed: boolean;
  addedTokens: string[];
}

export function tokens(text: string): string[] {
  const out: string[] = [];
  for (const word of text.toLowerCase().match(/[a-z0-9]{2,}/g) ?? []) out.push(word);
  for (const run of text.match(/[\u4e00-\u9fff]+/g) ?? []) {
    if (run.length === 1) out.push(run);
    for (let i = 0; i < run.length - 1; i += 1) out.push(run.slice(i, i + 2));
  }
  return out;
}

/** Content present in `after` that the author never wrote. */
export function addedContent(before: string, after: string): string[] {
  const known = new Set(tokens(before));
  return [...new Set(tokens(after).filter((token) => !known.has(token)))];
}

/**
 * Local polisher: normalises spacing and punctuation only. Wired as a stub on
 * purpose - a real model goes behind the same interface and the same guard.
 */
export function polishSummary(text: string): PolishResult {
  const normalised = text
    .replace(/\u3000/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[,;:]\s*/g, (match) => `${match.trim()} `)
    .replace(/\s+([。，；：])/g, "$1");
  const finished = normalised && !/[。！？.!?]$/.test(normalised) ? `${normalised}。` : normalised;
  const added = addedContent(text, finished);
  if (added.length > 0) {
    return { text, changed: false, addedTokens: added };
  }
  return { text: finished, changed: finished !== text, addedTokens: [] };
}
