"use client";

import { CalendarDays } from "lucide-react";
import Link from "next/link";

import { LiveClassItem } from "@/components/live-class";
import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { SiteHeader } from "@/components/site-header";
import { errorMessage } from "@/lib/http/http";
import {
  addDays,
  groupSchedule,
  mondayOf,
  rangeLabel,
  type LiveClass,
} from "@/lib/schedule";
import { courseHref } from "@/lib/weeks";
import { usePrimaryCourse, useSchedule } from "@/services/learn/learn.queries";

const card =
  "border-line rounded-[10px] border bg-white shadow-[0_1px_2px_rgba(11,27,51,0.08)]";

function Section({
  id,
  title,
  note,
  items,
  past = false,
}: {
  id: string;
  title: string;
  note?: string;
  items: LiveClass[];
  past?: boolean;
}) {
  return (
    <section aria-labelledby={id} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id={id} className="font-display m-0 text-lg font-semibold">
          {title}
        </h2>
        {note ? (
          <span className="text-ink-muted text-[13px]">{note}</span>
        ) : null}
      </div>
      <ul
        className={`${card} divide-line m-0 list-none divide-y overflow-hidden p-0`}
      >
        {items.map((item) => (
          <li key={item.id}>
            <LiveClassItem item={item} past={past} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function SchedulePage() {
  const schedule = useSchedule();
  const { primary } = usePrimaryCourse();
  const data = schedule.data;
  const groups = data ? groupSchedule(data.classes, data.today) : null;
  const cohorts = data
    ? [...new Set(data.classes.map((c) => c.cohort.title))]
    : [];
  const monday = data ? mondayOf(data.today) : "";
  const upcoming = groups
    ? groups.thisWeek.length + groups.nextWeek.length + groups.later.length
    : 0;

  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex max-w-[720px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        <div className="flex flex-col gap-1">
          <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold">
            Schedule
          </h1>
          <p className="text-ink-muted m-0 text-[13px] leading-[18px] [overflow-wrap:anywhere]">
            {cohorts.length ? `${cohorts.join(" · ")} · ` : ""}all times in WAT
            (Lagos)
          </p>
        </div>

        {schedule.isLoading ? (
          <LoadingBlock label="Loading your classes" />
        ) : schedule.isError || !groups ? (
          <ErrorBlock
            message={errorMessage(
              schedule.error,
              "We couldn't load your classes.",
            )}
            onRetry={() => schedule.refetch()}
          />
        ) : (
          <>
            {upcoming === 0 ? (
              <div className={`${card} flex flex-col items-start gap-3 p-6`}>
                <CalendarDays
                  className="text-ink-muted size-6"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <p className="m-0 text-[15px] leading-6">
                  No live classes are scheduled for you yet. When your cohort
                  has one, it shows here and on Home.
                </p>
                {primary ? (
                  <Link
                    href={courseHref(primary.course)}
                    className="text-action text-[15px] font-semibold no-underline"
                  >
                    Watch your recorded lectures
                  </Link>
                ) : null}
              </div>
            ) : null}
            {groups.thisWeek.length ? (
              <Section
                id="this-week"
                title="This week"
                note={rangeLabel(monday, addDays(monday, 6))}
                items={groups.thisWeek}
              />
            ) : upcoming ? (
              <p className="text-ink-muted m-0 text-[15px]">
                No more classes this week.
              </p>
            ) : null}
            {groups.nextWeek.length ? (
              <Section
                id="next-week"
                title="Next week"
                note={rangeLabel(addDays(monday, 7), addDays(monday, 13))}
                items={groups.nextWeek}
              />
            ) : null}
            {groups.later.length ? (
              <Section id="later" title="Later" items={groups.later} />
            ) : null}
            {groups.past.length ? (
              <details className="group">
                <summary className="text-action flex min-h-11 cursor-pointer items-center text-[15px] font-semibold">
                  <span className="group-open:hidden">
                    See past classes ({groups.past.length})
                  </span>
                  <span className="hidden group-open:inline">
                    Hide past classes
                  </span>
                </summary>
                <div className="mt-2">
                  <Section
                    id="past"
                    title="Past classes"
                    note="Last four weeks"
                    items={groups.past}
                    past
                  />
                </div>
              </details>
            ) : null}
          </>
        )}
      </main>
    </>
  );
}
