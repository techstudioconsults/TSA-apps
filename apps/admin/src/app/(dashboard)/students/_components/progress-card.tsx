"use client";

import { lastSeen } from "@/lib/student-status";
import type { StudentEnrolment } from "@/services/students/students.types";
import { StatusPill } from "../../learning/_components/status-pill";

const card = "bg-background flex min-w-0 flex-col gap-3 rounded-lg border p-5";

export function WeekStrip({ enrolment }: { enrolment: StudentEnrolment }) {
  if (!enrolment.weeks.length) return null;
  const finished = enrolment.weeks.filter(
    (w) => w.total > 0 && w.done === w.total,
  ).length;
  return (
    <div className="flex flex-col gap-2">
      <ol
        aria-label={`${finished} of ${enrolment.weeks.length} weeks finished`}
        className="m-0 flex list-none gap-1 p-0"
      >
        {enrolment.weeks.map((week, index) => {
          const state =
            week.total > 0 && week.done === week.total
              ? "done"
              : week.done > 0
                ? "started"
                : "none";
          return (
            <li
              key={week.id}
              title={`Week ${index + 1}: ${week.done} of ${week.total} lectures`}
              className={`h-6 min-w-0 flex-1 rounded-sm ${state === "done" ? "bg-primary" : state === "started" ? "bg-primary/40" : "bg-primary/10"}`}
            >
              <span className="sr-only">
                Week {index + 1}: {week.done} of {week.total} lectures
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-muted-foreground text-xs">
        {enrolment.weeks.length} weeks · dark is finished, light is started,
        pale is not started
      </p>
    </div>
  );
}

export function ProgressCard({
  enrolment,
  cohortTitle,
}: {
  enrolment: StudentEnrolment;
  cohortTitle?: string | null;
}) {
  const p = enrolment.progress;
  return (
    <section
      aria-label={`Progress in ${enrolment.courseTitle}`}
      className={card}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold [overflow-wrap:anywhere]">
            {enrolment.courseTitle}
          </h2>
          {cohortTitle ? (
            <p className="text-muted-foreground text-xs">{cohortTitle}</p>
          ) : null}
        </div>
        {enrolment.completedAt ? (
          <StatusPill tone="success">Finished</StatusPill>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label={`${enrolment.courseTitle} progress`}
        aria-valuenow={p.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-primary/10 h-2 rounded-full"
      >
        <div
          className="bg-primary h-2 rounded-full"
          style={{ width: `${p.percent}%` }}
        />
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <span className="tabular-nums">
          {p.completedLectures} of {p.totalLectures} lectures done ({p.percent}
          %)
        </span>
        <span className="text-muted-foreground">
          Last active: {lastSeen(p.lastActivityAt).toLowerCase()}
        </span>
      </div>
      <WeekStrip enrolment={enrolment} />
    </section>
  );
}
