"use client";

import {
  CheckCircle2,
  ChevronDown,
  Circle,
  FileText,
  Lock,
  PlayCircle,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { formatDuration, lectureMeta } from "@/lib/format";
import type { OutlineLecture } from "@/services/learn/learn.types";

function StatusIcon({
  lecture,
  next,
}: {
  lecture: OutlineLecture;
  next: boolean;
}) {
  const cls = "size-5 shrink-0";
  if (lecture.locked)
    return (
      <Lock
        className={`${cls} text-ink-muted`}
        strokeWidth={1.5}
        aria-label="Locked"
      />
    );
  if (lecture.completed)
    return (
      <CheckCircle2
        className={`${cls} text-ok`}
        strokeWidth={1.5}
        aria-label="Done"
      />
    );
  if (next)
    return (
      <PlayCircle
        className={`${cls} text-action`}
        strokeWidth={1.5}
        aria-label="Up next"
      />
    );
  if (lecture.type === "text")
    return (
      <FileText
        className={`${cls} text-line-strong`}
        strokeWidth={1.5}
        aria-label="Reading, not started"
      />
    );
  return (
    <Circle
      className={`${cls} text-line-strong`}
      strokeWidth={1.5}
      aria-label="Not started"
    />
  );
}

function LectureRow({
  lecture,
  number,
  next,
  current,
}: {
  lecture: OutlineLecture;
  number: number;
  next: boolean;
  current: boolean;
}) {
  const inner = (
    <>
      <StatusIcon lecture={lecture} next={next} />
      <span className="min-w-0 flex-1 text-[15px] leading-[22px] [overflow-wrap:anywhere]">
        <span className="sr-only">Lecture {number}: </span>
        {lecture.title}
      </span>
      <span className="text-ink-muted shrink-0 text-[13px] whitespace-nowrap">
        {lectureMeta(lecture.type, lecture.durationSeconds)}
      </span>
    </>
  );
  const base = "flex min-h-12 items-center gap-3 px-4 py-2.5 sm:px-5";
  if (lecture.locked)
    return <div className={`${base} text-ink-muted`}>{inner}</div>;
  return (
    <Link
      href={`/lectures/${lecture.id}`}
      aria-current={current ? "page" : undefined}
      className={`${base} no-underline ${current ? "bg-action-soft text-action border-action border-l-[3px] pl-[13px] font-semibold sm:pl-[17px]" : "text-ink hover:bg-surface-sunken"}`}
    >
      {inner}
    </Link>
  );
}

/**
 * One week's lectures, as on Home: finished lectures folded away, the next lecture
 * highlighted with a Resume button, then the rest.
 */
export function WeekPlanList({
  lectures,
  nextId,
  resumeLabel,
}: {
  lectures: OutlineLecture[];
  nextId: string | null;
  resumeLabel?: string;
}) {
  const [showDone, setShowDone] = useState(false);
  const done = lectures.filter((lecture) => lecture.completed);
  const panelId = "done-lectures";

  return (
    <ol className="m-0 list-none p-0">
      {done.length ? (
        <li className="border-line-soft border-b">
          <button
            type="button"
            aria-expanded={showDone}
            aria-controls={panelId}
            onClick={() => setShowDone((v) => !v)}
            className="text-ink hover:bg-surface-sunken flex min-h-12 w-full items-center gap-3 px-4 py-2.5 text-left sm:px-5"
          >
            <CheckCircle2
              className="text-ok size-5 shrink-0"
              strokeWidth={1.5}
              aria-hidden
            />
            <span className="flex-1 text-[15px]">
              {done.length} {done.length === 1 ? "lecture" : "lectures"} done
            </span>
            <span className="text-action text-[15px] font-semibold">
              {showDone ? "Hide" : "Show"}
            </span>
            <ChevronDown
              className={`text-ink-muted size-4 transition-transform ${showDone ? "rotate-180" : ""}`}
              strokeWidth={1.5}
              aria-hidden
            />
          </button>
          {showDone ? (
            <ol
              id={panelId}
              className="border-line-soft m-0 list-none border-t p-0"
            >
              {lectures.map((lecture, index) =>
                lecture.completed ? (
                  <li
                    key={lecture.id}
                    className="border-line-soft border-b last:border-b-0"
                  >
                    <LectureRow
                      lecture={lecture}
                      number={index + 1}
                      next={false}
                      current={false}
                    />
                  </li>
                ) : null,
              )}
            </ol>
          ) : null}
        </li>
      ) : null}
      {lectures.map((lecture, index) => {
        if (lecture.completed) return null;
        const isNext = lecture.id === nextId;
        if (isNext) {
          const stoppedAt =
            lecture.type === "video" &&
            lecture.lastPositionSeconds > 0 &&
            lecture.lastPositionSeconds < lecture.durationSeconds;
          return (
            <li
              key={lecture.id}
              className="bg-action-soft border-line-soft border-b last:border-b-0"
            >
              <div className="flex flex-wrap items-center gap-3 px-4 py-3 sm:px-5">
                <StatusIcon lecture={lecture} next />
                <span className="flex min-w-[200px] flex-1 flex-col">
                  <span className="text-ink text-[15px] leading-[22px] font-semibold [overflow-wrap:anywhere]">
                    <span className="sr-only">
                      Up next, lecture {index + 1}:{" "}
                    </span>
                    {lecture.title}
                  </span>
                  <span className="text-ink-muted text-[13px] leading-[18px]">
                    {stoppedAt
                      ? `You stopped at ${formatDuration(lecture.lastPositionSeconds)} of ${formatDuration(lecture.durationSeconds)}`
                      : lectureMeta(lecture.type, lecture.durationSeconds)}
                  </span>
                </span>
                <Link
                  href={`/lectures/${lecture.id}`}
                  className="bg-action hover:bg-action-hover flex h-11 w-full items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold text-white no-underline sm:w-auto"
                >
                  <PlayCircle
                    className="size-5"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  {resumeLabel ??
                    (stoppedAt ? "Resume lecture" : "Start lecture")}
                </Link>
              </div>
            </li>
          );
        }
        return (
          <li
            key={lecture.id}
            className="border-line-soft border-b last:border-b-0"
          >
            <LectureRow
              lecture={lecture}
              number={index + 1}
              next={false}
              current={false}
            />
          </li>
        );
      })}
    </ol>
  );
}

/** A week's lectures in order (Course page and the lecture sidebar). */
export function WeekLectures({
  lectures,
  currentId,
  nextId,
}: {
  lectures: OutlineLecture[];
  currentId?: string;
  nextId?: string | null;
}) {
  return (
    <ol className="m-0 list-none p-0">
      {lectures.map((lecture, index) => (
        <li
          key={lecture.id}
          className="border-line-soft border-b last:border-b-0"
        >
          <LectureRow
            lecture={lecture}
            number={index + 1}
            next={lecture.id === nextId}
            current={lecture.id === currentId}
          />
        </li>
      ))}
    </ol>
  );
}
