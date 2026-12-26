import type { Receipt } from "@petaccess/storage-adapters";

export type ReceiptCounts = {
  received: number;
  approved: number;
  hold: number;
  withdrawn: number;
  local: number;
};

/** One line that answers "what happened to what I sent?" without opening each record. */
export function summarizeReceipts(
  visits: { key?: string; receipt?: Receipt; exported?: number }[],
): ReceiptCounts {
  const counts: ReceiptCounts = { received: 0, approved: 0, hold: 0, withdrawn: 0, local: 0 };
  for (const { key, receipt, exported } of visits) {
    if (receipt) {
      for (const item of receipt.items) {
        if (item.status === "received") counts.received++;
        if (item.status === "approved" || item.status === "published" || item.status === "merged")
          counts.approved++;
        if (item.status === "hold") counts.hold++;
        if (item.status === "withdrawn") counts.withdrawn++;
      }
    } else if (key || exported) counts.received++;
    else counts.local++;
  }
  return counts;
}
