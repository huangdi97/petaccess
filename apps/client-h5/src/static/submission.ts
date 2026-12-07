/**
 * Attachment metadata for a contribution package. The image itself is never
 * embedded in the JSON: the package names the file and its hash, and the file
 * travels beside it. A reviewer can then look at the picture, and a hash tells
 * them the one they received is the one that was hashed here.
 */
export interface AttachmentMeta {
  filename: string;
  sha256: string;
  bytes: number;
  caption: string | null;
}

async function sha256Hex(bytes: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function describeAttachment(file: File): Promise<AttachmentMeta> {
  return {
    filename: file.name,
    sha256: await sha256Hex(await file.arrayBuffer()),
    bytes: file.size,
    caption: null,
  };
}
