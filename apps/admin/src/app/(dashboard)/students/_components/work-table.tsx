"use client";

import { ErrorEmptyState } from "@workspace/ui/lib";
import { dueLabel } from "@/lib/class-time";
import { useStudentWorkQuery } from "@/services/assignments/assignments.queries";
import type { StudentWorkRow } from "@/services/assignments/assignments.types";
import {
  StatusPill,
  type PillTone,
} from "../../learning/_components/status-pill";

const STATE: Record<
  StudentWorkRow["status"],
  { label: string; tone: PillTone }
> = {
  not_started: { label: "Not started", tone: "neutral" },
  draft: { label: "Draft saved", tone: "neutral" },
  submitted: { label: "To mark", tone: "warning" },
  resubmit: { label: "Sent back", tone: "warning" },
  marked: { label: "Marked", tone: "success" },
};

/** A student's assignments and quizzes, for the admin and tutor student pages. */
export function StudentWork({ studentId }: { studentId: string }) {
  const work = useStudentWorkQuery(studentId);
  const rows = work.data ?? [];
  return (
    <section
      aria-labelledby="work-heading"
      className="bg-background flex min-w-0 flex-col gap-3 rounded-lg border p-5"
    >
      <h2 id="work-heading" className="text-base font-semibold">
        Assignments and quizzes
      </h2>
      {work.isLoading ? (
        <div
          role="status"
          aria-label="Loading their work"
          className="bg-muted h-16 animate-pulse rounded"
        />
      ) : work.isError ? (
        <ErrorEmptyState onRetry={work.refetch} />
      ) : rows.length === 0 ? (
        <p className="text-muted-foreground text-sm">
          No assignments or quizzes have been published for their courses yet.
        </p>
      ) : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="text-muted-foreground text-left">
                <th scope="col" className="py-2 pr-3 font-medium">
                  Title
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Due
                </th>
                <th scope="col" className="py-2 pr-3 font-medium">
                  Status
                </th>
                <th scope="col" className="py-2 text-right font-medium">
                  Mark
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const st = STATE[r.status];
                return (
                  <tr key={r.id} className="border-t align-top">
                    <td className="py-2 pr-3">
                      <div className="font-semibold [overflow-wrap:anywhere]">
                        {r.title}
                      </div>
                      <div className="text-muted-foreground text-xs">
                        {r.kind === "quiz" ? "Quiz" : "Assignment"}
                        {r.week ? ` · week ${r.week}` : ""}
                      </div>
                    </td>
                    <td className="py-2 pr-3 whitespace-nowrap">
                      {dueLabel(r.dueDate, r.dueTime)}
                    </td>
                    <td className="py-2 pr-3">
                      <StatusPill tone={st.tone}>{st.label}</StatusPill>
                      {r.late ? (
                        <div className="mt-1 text-xs text-amber-800">
                          Handed in late
                        </div>
                      ) : null}
                    </td>
                    <td className="py-2 text-right whitespace-nowrap tabular-nums">
                      {r.status === "marked" && r.mark !== null ? (
                        <>
                          {r.mark} of {r.maxMarks}
                          <div
                            className={`text-xs ${r.mark >= r.passMark ? "text-emerald-700" : "text-red-700"}`}
                          >
                            {r.mark >= r.passMark ? "Passed" : "Not passed"}
                          </div>
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
