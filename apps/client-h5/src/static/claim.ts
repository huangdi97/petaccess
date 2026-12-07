/** A claim is how a venue asks to speak for itself. It is a package, never a session. */
import { readTermsAcceptance } from "./terms.ts";

export interface ClaimDraft {
  placeId: string;
  claimant: string;
  role: string;
  proof: string;
}

export function buildClaimPackage(draft: ClaimDraft): string {
  const acceptance = readTermsAcceptance();
  if (!acceptance) throw new Error("申请认领前需要先阅读并同意用户协议");
  if (draft.proof.trim().length < 20) throw new Error("请写清证明方式（至少 20 个字）");
  return JSON.stringify(
    {
      schema: "petaccess-claim/1",
      exported_at: new Date().toISOString(),
      claim: {
        place_id: draft.placeId,
        claimant: draft.claimant.trim() || "未署名",
        role: draft.role.trim() || "管理方",
        proof: draft.proof.trim(),
      },
      terms: { version: acceptance.version, accepted_at: acceptance.accepted_at },
      delivery_status: "EXPORTED_BY_USER",
      not_delivered: true,
    },
    null,
    2,
  );
}
