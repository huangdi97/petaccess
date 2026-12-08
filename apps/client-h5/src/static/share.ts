/**
 * Sharing a place, not a person: the link carries a place id and a dataset
 * version, never a pet, a preference or a location history.
 */
export type ShareOutcome = "shared" | "copied" | "failed";

export async function shareLink(options: {
  title: string;
  text: string;
  url: string;
  copyOnly?: boolean;
}): Promise<ShareOutcome> {
  if (!options.copyOnly && typeof navigator.share === "function") {
    try {
      await navigator.share({ title: options.title, text: options.text, url: options.url });
      return "shared";
    } catch {
      // Dismissed or unsupported in this context: fall through to copying.
    }
  }
  try {
    await navigator.clipboard.writeText(options.url);
    return "copied";
  } catch {
    return "failed";
  }
}
