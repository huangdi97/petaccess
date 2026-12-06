/**
 * A dispute is a package a person hands over, not a comment we host: it names the
 * exact record being challenged, states the grounds, and carries the terms version
 * the complainant accepted. Nothing publishes until a maintainer decides.
 */
import { readTermsAcceptance } from "./terms.ts";

export const DISPUTE_REASONS = [
  { code: "factually_wrong", label: "事实与现场不符" },
  { code: "out_of_date", label: "已过时 / 规则已变更" },
  { code: "not_this_venue", label: "不是这个场所" },
  { code: "unfair_characterisation", label: "描述带有不当评价" },
  { code: "rights_issue", label: "涉及权利（肖像/版权）" },
] as const;

export interface DisputeDraft {
  placeId: string;
  subjectType: "rule" | "observation" | "media" | "place";
  subjectId: string;
  reasonCode: string;
  statement: string;
  filedBy: string;
}

export function buildDisputePackage(draft: DisputeDraft): string {
  const acceptance = readTermsAcceptance();
  if (!acceptance) throw new Error("提交异议前需要先阅读并同意用户协议");
  if (draft.statement.trim().length < 10) throw new Error("请写清理由（至少 10 个字）");
  const document = {
    schema: "petaccess-dispute/1",
    exported_at: new Date().toISOString(),
    dispute: {
      place_id: draft.placeId,
      subject_type: draft.subjectType,
      subject_id: draft.subjectId,
      reason_code: draft.reasonCode,
      statement: draft.statement.trim(),
      filed_by: draft.filedBy.trim() || "未署名",
    },
    terms: { version: acceptance.version, accepted_at: acceptance.accepted_at },
    delivery_status: "EXPORTED_BY_USER",
    not_delivered: true,
  };
  return JSON.stringify(document, null, 2);
}
