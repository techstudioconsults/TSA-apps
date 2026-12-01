"use client";

import {
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  Circle,
  MessageCircle,
  PlayCircle,
} from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";

import { Notice } from "@/components/notice";
import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { ProgressBar } from "@/components/progress-bar";
import { SiteHeader } from "@/components/site-header";
import { WeekLectures } from "@/components/week-list";
import { supportLink } from "@/lib/config";
import { formatDate } from "@/lib/format";
import { errorMessage } from "@/lib/http/http";
import {
  currentWeek,
  doneCount,
  groupWeeks,
  nextLectureId,
  splitWeekTitle,
  weekRange,
} from "@/lib/weeks";
import { useCourseOutline } from "@/services/learn/learn.queries";
import type { OutlineSection } from "@/services/learn/learn.types";

const card =
  "border-line overflow-hidden rounded-[10px] border bg-white shadow-[0_1px_2px_rgba(11,27,51,0.08)]";

function WeekRow({
  section,
  number,
  current,
  nextId,
  open,
  onToggle,
}: {
  section: OutlineSection;
  number: number;
  current: boolean;
  nextId: string | null;
  open: boolean;
  onToggle: () => void;
}) {
  const done = doneCount(section);
  const total = section.lectures.length;
  const finished = total > 0 && done === total;
  const panelId = `week-panel-${section.id}`;
  const { week } = splitWeekTitle(section.title);
  // Titles usually carry their own week ("Week 3"); others ("Intro to AI Prompts") are shown as they are
  const label = week;
  const spoken = week.toLowerCase().startsWith("week")
    ? week
    : `Week ${number}, ${week}`;

  return (
    <li
      id={`week-${section.id}`}
      className="border-line-soft scroll-mt-4 border-t first:border-t-0"
    >
      <h3 className="m-0">
        <button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className={`flex min-h-14 w-full items-center gap-3 px-4 py-2.5 text-left sm:px-5 ${current ? "bg-action-soft" : "hover:bg-surface-sunken"}`}
        >
          {finished ? (
            <CheckCircle2
              className="text-ok size-5 shrink-0"
              strokeWidth={1.5}
              aria-label="Finished"
            />
          ) : current ? (
            <PlayCircle
              className="text-action size-5 shrink-0"
              strokeWidth={1.5}
              aria-label="Current week"
            />
          ) : (
            <Circle
              className="text-line-strong size-5 shrink-0"
              strokeWidth={1.5}
              aria-hidden
            />
          )}
          <span className="flex min-w-0 flex-1 flex-col">
            <span
              className={`text-ink text-[15px] leading-[22px] [overflow-wrap:anywhere] ${current ? "font-semibold" : "font-normal"}`}
            >
              <span aria-hidden>{label}</span>
              <span className="sr-only">{spoken}</span>
            </span>
            {current ? (
              <span className="text-ink-muted text-[13px]">Continue here</span>
            ) : null}
            {section.skipped ? (
              <span className="text-ink-muted text-[13px]">
                Skipped. You can watch it any time.
              </span>
            ) : null}
          </span>
          <span className="text-ink-muted shrink-0 text-[13px] whitespace-nowrap">
            {done} of {total}
          </span>
          <ChevronDown
            className={`text-ink-muted size-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
            strokeWidth={1.5}
            aria-hidden
          />
        </button>
      </h3>
      {open ? (
        <div id={panelId} className="border-line-soft border-t">
          <WeekLectures lectures={section.lectures} nextId={nextId} />
        </div>
      ) : null}
    </li>
  );
}

export default function CoursePage() {
  const { slug } = useParams<{ slug: string }>();
  const outline = useCourseOutline(slug);
  const data = outline.data;
  const week = data ? currentWeek(data) : null;
  const nextId = data ? nextLectureId(data, week?.section ?? null) : null;
  const active = Boolean(data?.enrolment?.active);
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());

  // Open the current week, and a week linked from Home (#week-<id>)
  useEffect(() => {
    if (!data) return;
    const ids = new Set<string>();
    if (week) ids.add(week.section.id);
    const hash =
      typeof window !== "undefined"
        ? window.location.hash.replace("#week-", "")
        : "";
    if (hash && data.sections.some((s) => s.id === hash)) ids.add(hash);
    setOpenIds(ids);
    if (hash)
      requestAnimationFrame(() =>
        document.getElementById(`week-${hash}`)?.scrollIntoView(),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per course load
  }, [data?.course.id]);

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        <Link
          href="/"
          className="text-action flex min-h-11 w-fit items-center gap-1 text-[15px] font-medium no-underline lg:hidden"
        >
          <ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden /> Home
        </Link>
        {outline.isLoading ? (
          <LoadingBlock label="Loading the course" />
        ) : outline.isError || !data ? (
          <ErrorBlock
            message={errorMessage(
              outline.error,
              "We couldn't load this course.",
            )}
            onRetry={() => outline.refetch()}
          />
        ) : (
          <>
            <header className="flex flex-wrap items-end justify-between gap-4">
              <div className="flex min-w-0 flex-[1_1_420px] flex-col gap-3">
                <div className="flex flex-col gap-1">
                  <span className="text-ink-muted text-[13px] font-medium">
                    Your programme
                  </span>
                  <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold tracking-[-0.01em] text-balance [overflow-wrap:anywhere]">
                    {data.course.title}
                  </h1>
                </div>
                {data.enrolment ? (
                  <>
                    <div className="max-w-[480px]">
                      <ProgressBar
                        value={data.progress.percent}
                        label="Programme progress"
                      />
                    </div>
                    <p className="text-ink-muted m-0 text-[13px]">
                      {data.progress.completedLectures} of{" "}
                      {data.progress.totalLectures} lectures done ·{" "}
                      {active
                        ? data.enrolment.expiresAt
                          ? `access until ${formatDate(data.enrolment.expiresAt)}`
                          : "access has no end date"
                        : `access ended ${formatDate(data.enrolment.expiresAt)}`}
                    </p>
                  </>
                ) : null}
              </div>
              {active && nextId && week ? (
                <Link
                  href={`/lectures/${nextId}`}
                  className="bg-action hover:bg-action-hover flex h-12 items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold text-white no-underline max-sm:w-full"
                >
                  <PlayCircle
                    className="size-5"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  {data.progress.completedLectures > 0
                    ? `Continue week ${week.number}`
                    : "Start week 1"}
                </Link>
              ) : null}
            </header>

            {data.enrolment && !active ? (
              <Notice
                tone="caution"
                title={`Your access ended ${formatDate(data.enrolment.expiresAt)}.`}
              >
                Your progress is saved.{" "}
                <a
                  href={supportLink(
                    `Hello Tech Studio Academy, I'd like to renew my access to ${data.course.title}.`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold underline"
                >
                  <MessageCircle
                    className="size-4"
                    strokeWidth={1.5}
                    aria-hidden
                  />{" "}
                  Ask about renewing on WhatsApp
                </a>
              </Notice>
            ) : !data.enrolment ? (
              <Notice tone="info" title="You aren't enrolled in this course.">
                You can watch the free preview lectures.
              </Notice>
            ) : null}

            {data.sections.length === 0 ? (
              <p className="text-ink-muted m-0 text-[15px]">
                The lectures for this course aren&apos;t ready yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[repeat(auto-fit,minmax(340px,1fr))]">
                {groupWeeks(data.sections).map((group) => (
                  <section
                    key={`${group.part}-${group.weeks[0].number}`}
                    aria-label={group.part ?? "Weeks"}
                    className={card}
                  >
                    {group.part ? (
                      <div className="flex items-baseline justify-between gap-3 px-4 pt-3 pb-2 sm:px-5">
                        <h2 className="font-display m-0 text-base font-semibold">
                          {group.part}
                        </h2>
                        <span className="text-ink-muted text-[13px] whitespace-nowrap">
                          {weekRange(group)}
                        </span>
                      </div>
                    ) : null}
                    <ol
                      className={`m-0 list-none p-0 ${group.part ? "border-line-soft border-t" : ""}`}
                    >
                      {group.weeks.map(({ section, number }) => (
                        <WeekRow
                          key={section.id}
                          section={section}
                          number={number}
                          current={active && week?.section.id === section.id}
                          nextId={active ? nextId : null}
                          open={openIds.has(section.id)}
                          onToggle={() => toggle(section.id)}
                        />
                      ))}
                    </ol>
                  </section>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </>
  );
}
