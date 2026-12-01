"use client";

import { STATE_LABEL, type WorkItem } from "@/lib/work";

/** Where a piece of work stands, in words and colour. */
export function StatePill({
  item,
}: {
  item: Pick<WorkItem, "state" | "passed" | "overdue">;
}) {
  const tone =
    item.state === "marked"
      ? item.passed
        ? "bg-ok-soft text-ok"
        : "bg-bad-soft text-bad"
      : item.state === "resubmit" || item.overdue
        ? "bg-caution-soft text-caution"
        : item.state === "submitted"
          ? "bg-action-soft text-ink"
          : "bg-surface-sunken text-ink-muted";
  const label =
    item.state === "marked"
      ? item.passed
        ? "Passed"
        : "Not passed"
      : item.overdue && item.state !== "submitted"
        ? item.state === "draft"
          ? "Overdue · draft saved"
          : "Overdue"
        : STATE_LABEL[item.state];
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold whitespace-nowrap ${tone}`}
    >
      {label}
    </span>
  );
}
