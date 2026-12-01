"use client";

import {
  AlertTriangle,
  BookOpen,
  ChevronRight,
  MessageCircle,
  PartyPopper,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { ProgressBar } from "@/components/progress-bar";
import { SiteHeader } from "@/components/site-header";
import { WeekPlanList } from "@/components/week-list";
import { formatWhatsApp, supportLink } from "@/lib/config";
import { formatDate, greeting } from "@/lib/format";
import { errorMessage } from "@/lib/http/http";
import {
  courseHref,
  currentWeek,
  doneCount,
  nextLectureId,
  splitWeekTitle,
} from "@/lib/weeks";
import { useCurrentUser } from "@/services/auth/auth.queries";
import {
  useCourseOutline,
  usePrimaryCourse,
  useSchedule,
  useWork,
} from "@/services/learn/learn.queries";
import { dueLabel, dueSoon } from "@/lib/work";
import { LiveClassItem } from "@/components/live-class";
import { addDays, groupSchedule, isLive } from "@/lib/schedule";
import type { MyCourse } from "@/services/learn/learn.types";

const card =
  "border-line rounded-[10px] border bg-white shadow-[0_1px_2px_rgba(11,27,51,0.08)]";

function renewLink(course: MyCourse["course"]) {
  return supportLink(
    `Hello Tech Studio Academy, I'd like to renew my access to ${course.title}.`,
  );
}

function HelpCard() {
  return (
    <section
      aria-labelledby="help-heading"
      className={`${card} flex flex-col gap-1 px-5 py-4`}
    >
      <h2
        id="help-heading"
        className="font-display m-0 text-base font-semibold"
      >
        Need help?
      </h2>
      <a
        href={supportLink(
          "Hello Tech Studio Academy, I need help with the learning site.",
        )}
        target="_blank"
        rel="noopener noreferrer"
        className="text-action flex min-h-11 items-center gap-2 text-[15px] font-semibold no-underline"
      >
        <MessageCircle className="size-5" strokeWidth={1.5} aria-hidden />
        Message us on WhatsApp
        <span className="sr-only">
          {" "}
          on {formatWhatsApp()} (opens in a new tab)
        </span>
      </a>
    </section>
  );
}

function OtherCourses({ courses }: { courses: MyCourse[] }) {
  if (!courses.length) return null;
  return (
    <section
      aria-labelledby="other-heading"
      className={`${card} overflow-hidden`}
    >
      <h2
        id="other-heading"
        className="font-display m-0 px-5 pt-4 pb-2 text-base font-semibold"
      >
        Your other courses
      </h2>
      <ul className="m-0 list-none p-0">
        {courses.map((item) => (
          <li key={item.enrolmentId} className="border-line-soft border-t">
            <Link
              href={courseHref(item.course)}
              className="text-ink hover:bg-surface-sunken flex min-h-14 items-center gap-3 px-5 py-3 no-underline"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-[15px] font-semibold [overflow-wrap:anywhere]">
                  {item.course.title}
                </span>
                <span className="text-ink-muted text-[13px]">
                  {item.active
                    ? `${item.progress.completedLectures} of ${item.progress.totalLectures} lectures done`
                    : `Access ended ${formatDate(item.expiresAt)}`}
                </span>
              </span>
              <ChevronRight
                className="text-ink-muted size-5 shrink-0"
                strokeWidth={1.5}
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ProgrammeCard({ item }: { item: MyCourse }) {
  return (
    <section
      aria-labelledby="programme-heading"
      className={`${card} flex flex-col gap-3 px-5 py-4`}
    >
      <h2
        id="programme-heading"
        className="font-display m-0 text-base leading-6 font-semibold [overflow-wrap:anywhere]"
      >
        {item.course.title}
      </h2>
      <ProgressBar
        value={item.progress.percent}
        label={`${item.course.title} progress`}
      />
      <p className="text-ink-muted m-0 text-[13px] leading-[18px]">
        {item.progress.completedLectures} of {item.progress.totalLectures}{" "}
        lectures done ·{" "}
        {item.active
          ? item.expiresAt
            ? `access until ${formatDate(item.expiresAt)}`
            : "access has no end date"
          : `access ended ${formatDate(item.expiresAt)}`}
      </p>
      <Link
        href={courseHref(item.course)}
        className="text-action flex min-h-11 w-fit items-center text-[15px] font-semibold no-underline"
      >
        See all weeks
      </Link>
    </section>
  );
}

/** The next live class, if one is coming up in the next seven days. Nothing otherwise. */
function NextClass({ place }: { place: "top" | "below" }) {
  const schedule = useSchedule();
  if (!schedule.data) return null;
  const { next } = groupSchedule(schedule.data.classes, schedule.data.today);
  if (!next || next.date > addDays(schedule.data.today, 7)) return null;
  // Today's class goes above the lectures; later ones below, so Resume stays near the top
  const today = next.date === schedule.data.today;
  if ((place === "top") !== today) return null;
  const live = isLive(next);
  return (
    <section
      aria-labelledby="next-class-heading"
      className={`${card} overflow-hidden`}
    >
      <div className="flex items-baseline justify-between gap-2 px-4 pt-3">
        <h2
          id="next-class-heading"
          className="font-display m-0 text-base font-semibold"
        >
          {live
            ? "Live class on now"
            : next.date === schedule.data.today
              ? "Live class today"
              : "Next live class"}
        </h2>
        <Link
          href="/schedule"
          className="text-action flex min-h-11 items-center text-[13px] font-semibold no-underline"
        >
          Full schedule
        </Link>
      </div>
      <LiveClassItem item={next} showDay={next.date !== schedule.data.today} />
    </section>
  );
}

/** Work still to do that's due in the next week (overdue first). Nothing when there's none. */
function DueSoon() {
  const work = useWork();
  if (!work.data) return null;
  const items = dueSoon(work.data).slice(0, 3);
  if (!items.length) return null;
  return (
    <section
      aria-labelledby="due-heading"
      className={`${card} overflow-hidden`}
    >
      <div className="flex items-baseline justify-between gap-2 px-4 pt-3">
        <h2
          id="due-heading"
          className="font-display m-0 text-base font-semibold"
        >
          Due soon
        </h2>
        <Link
          href="/assignments"
          className="text-action flex min-h-11 items-center text-[13px] font-semibold no-underline"
        >
          All assignments
        </Link>
      </div>
      <ul className="divide-line m-0 list-none divide-y p-0">
        {items.map((w) => (
          <li key={w.id}>
            <Link
              href={`/assignments/${w.id}`}
              className="text-ink flex items-center gap-3 px-4 py-3 no-underline"
            >
              <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                <span className="text-[15px] leading-[22px] font-semibold [overflow-wrap:anywhere]">
                  {w.title}
                </span>
                <span
                  className={`text-[13px] ${w.overdue ? "text-caution font-semibold" : "text-ink-muted"}`}
                >
                  {w.overdue ? "Overdue · was due " : "Due "}
                  {dueLabel(w.dueDate, w.dueTime)}
                  {w.state === "draft"
                    ? " · draft saved"
                    : w.state === "resubmit"
                      ? " · sent back to you"
                      : ""}
                </span>
              </span>
              <ChevronRight
                className="text-ink-muted size-5 shrink-0"
                strokeWidth={1.5}
                aria-hidden
              />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

function ThisWeek({ item, others }: { item: MyCourse; others: MyCourse[] }) {
  const slug = item.course.slug ?? item.course.id;
  const outline = useCourseOutline(slug);

  if (outline.isLoading) return <LoadingBlock label="Loading this week" />;
  if (outline.isError || !outline.data)
    return (
      <ErrorBlock
        message={errorMessage(outline.error, "We couldn't load this week.")}
        onRetry={() => outline.refetch()}
      />
    );

  const data = outline.data;
  const week = currentWeek(data);
  if (!week) {
    return (
      <div className={`${card} flex flex-col items-start gap-3 p-6`}>
        <BookOpen
          className="text-ink-muted size-6"
          strokeWidth={1.5}
          aria-hidden
        />
        <p className="m-0 text-[15px] leading-6">
          The lectures for {item.course.title} aren&apos;t ready yet. Check back
          soon.
        </p>
      </div>
    );
  }

  const nextId = nextLectureId(data, week.section);
  const finishedCourse =
    data.progress.totalLectures > 0 &&
    data.progress.completedLectures >= data.progress.totalLectures;
  const done = doneCount(week.section);
  const total = week.section.lectures.length;
  const weekPercent = total ? Math.round((done / total) * 100) : 0;
  const { week: weekTitle } = splitWeekTitle(week.section.title);
  const following = data.sections[week.number] ?? null;

  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1">
            <p className="text-ink-muted m-0 text-[13px] leading-[18px] font-medium [overflow-wrap:anywhere]">
              {item.course.title} · week {week.number} of {data.sections.length}
            </p>
            <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold tracking-[-0.01em] text-balance [overflow-wrap:anywhere]">
              {weekTitle}
            </h1>
          </div>
          <div className="max-w-[480px]">
            <ProgressBar value={weekPercent} label="This week's progress" />
          </div>
          <p className="text-ink-muted m-0 text-[13px]">
            {done} of {total} {total === 1 ? "lecture" : "lectures"} done this
            week
          </p>
        </div>

        {finishedCourse ? (
          <div
            className="bg-ok-soft text-ok flex items-start gap-3 rounded-[10px] p-4"
            role="status"
          >
            <PartyPopper
              className="size-5 shrink-0"
              strokeWidth={1.5}
              aria-hidden
            />
            <p className="text-ink m-0 text-[15px] leading-6">
              You&apos;ve watched every lecture in {item.course.title}. You can
              rewatch any of them from the Course page.
            </p>
          </div>
        ) : null}

        <NextClass place="top" />

        <section
          aria-label={`Week ${week.number} lectures`}
          className={`${card} overflow-hidden`}
        >
          <WeekPlanList lectures={week.section.lectures} nextId={nextId} />
        </section>

        <NextClass place="below" />
        <DueSoon />
      </div>

      <aside
        className="flex min-w-0 flex-[1_1_320px] flex-col gap-4"
        aria-label="Your programme"
      >
        <ProgrammeCard item={item} />
        {following ? (
          <Link
            href={`${courseHref(item.course)}#week-${following.id}`}
            className={`${card} text-ink flex items-center gap-3 px-5 py-4 no-underline`}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-ink-muted text-[13px]">
                Next · week {week.number + 1}
              </span>
              <span className="text-[15px] leading-[22px] font-semibold [overflow-wrap:anywhere]">
                {splitWeekTitle(following.title).week}
              </span>
              <span className="text-ink-muted text-[13px]">
                {following.lectures.length}{" "}
                {following.lectures.length === 1 ? "lecture" : "lectures"}
              </span>
            </span>
            <ChevronRight
              className="text-ink-muted size-5 shrink-0"
              strokeWidth={1.5}
              aria-hidden
            />
          </Link>
        ) : null}
        <OtherCourses courses={others} />
        <HelpCard />
      </aside>
    </div>
  );
}

function AccessEnded({
  item,
  others,
  firstName,
}: {
  item: MyCourse;
  others: MyCourse[];
  firstName?: string;
}) {
  return (
    <div className="flex flex-wrap items-start gap-6">
      <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
        <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold">
          {greeting()}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <section
          aria-labelledby="ended-heading"
          className="bg-caution-soft border-caution flex flex-col gap-4 rounded-[10px] border p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle
              className="text-caution size-5 shrink-0"
              strokeWidth={1.5}
              aria-hidden
            />
            <div className="flex flex-col gap-1">
              <h2
                id="ended-heading"
                className="font-display text-ink m-0 text-base font-semibold"
              >
                Your access to {item.course.title} ended on{" "}
                {formatDate(item.expiresAt)}
              </h2>
              <p className="text-ink m-0 text-[15px] leading-6">
                Your progress is saved and comes back when your access is
                renewed.
              </p>
            </div>
          </div>
          <a
            href={renewLink(item.course)}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-action hover:bg-action-hover flex h-12 items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold text-white no-underline sm:w-fit"
          >
            <MessageCircle className="size-5" strokeWidth={1.5} aria-hidden />
            Ask about renewing on WhatsApp
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </section>
      </div>
      <aside
        className="flex min-w-0 flex-[1_1_320px] flex-col gap-4"
        aria-label="Your programme"
      >
        <ProgrammeCard item={item} />
        <OtherCourses courses={others} />
        <HelpCard />
      </aside>
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const courses = usePrimaryCourse();
  const primary = courses.primary;
  const askStart = Boolean(primary?.active && primary.needsStartChoice);

  // Imported students pick their starting week once, before anything else
  useEffect(() => {
    if (askStart && primary)
      router.replace(`/start/${primary.course.slug ?? primary.course.id}`);
  }, [askStart, primary, router]);

  const others = (courses.data ?? []).filter(
    (item) => item.enrolmentId !== primary?.enrolmentId,
  );

  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex max-w-[1240px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        {courses.isLoading || askStart ? (
          <LoadingBlock label="Loading your course" />
        ) : courses.isError ? (
          <ErrorBlock
            message={errorMessage(
              courses.error,
              "We couldn't load your courses.",
            )}
            onRetry={() => courses.refetch()}
          />
        ) : !primary ? (
          <>
            <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold">
              {greeting()}
              {user ? `, ${user.firstName}` : ""}
            </h1>
            <div className={`${card} flex flex-col items-start gap-3 p-6`}>
              <BookOpen
                className="text-ink-muted size-6"
                strokeWidth={1.5}
                aria-hidden
              />
              <p className="m-0 text-[15px] leading-6">
                You aren&apos;t enrolled in a course yet. If you&apos;ve just
                paid, it can take a few hours to appear.
              </p>
              <a
                href={supportLink(
                  "Hello Tech Studio Academy, I paid but I can't see my course on the learning site.",
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="text-action flex min-h-11 items-center gap-2 text-[15px] font-semibold no-underline"
              >
                <MessageCircle
                  className="size-5"
                  strokeWidth={1.5}
                  aria-hidden
                />{" "}
                Message us on WhatsApp
              </a>
            </div>
          </>
        ) : primary.active ? (
          <ThisWeek item={primary} others={others} />
        ) : (
          <AccessEnded
            item={primary}
            others={others}
            firstName={user?.firstName}
          />
        )}
      </main>
    </>
  );
}
