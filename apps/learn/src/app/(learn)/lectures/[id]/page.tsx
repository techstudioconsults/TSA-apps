"use client";

import { CheckCircle2, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { useState } from "react";

import { LectureIcon } from "@/components/lecture-icon";
import { Notice } from "@/components/notice";
import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { ProgressBar } from "@/components/progress-bar";
import { SiteHeader } from "@/components/site-header";
import { supportLink } from "@/lib/config";
import { splitWeekTitle } from "@/lib/weeks";
import { useCurrentUser } from "@/services/auth/auth.queries";
import { lectureMeta } from "@/lib/format";
import { errorMessage } from "@/lib/http/http";
import {
  useCompleteLecture,
  useCourseOutline,
  useLecture,
} from "@/services/learn/learn.queries";
import type { LectureDetail } from "@/services/learn/learn.types";
import { LectureBody } from "./lecture-body";
import { VideoPlayer } from "./video-player";

/** The lecture's own week, not the whole course: 143 rows under a video is too many on a phone. */
function WeekSidebar({ lecture }: { lecture: LectureDetail }) {
  const courseKey = lecture.course.slug ?? lecture.course.id;
  const outline = useCourseOutline(courseKey);
  const [showAll, setShowAll] = useState(false);
  const data = outline.data;
  const weekIndex = data
    ? data.sections.findIndex((s) => s.id === lecture.section.id)
    : -1;
  const week = weekIndex >= 0 && data ? data.sections[weekIndex] : null;
  const position = week
    ? week.lectures.findIndex((l) => l.id === lecture.id)
    : -1;
  const done = week ? week.lectures.filter((l) => l.completed).length : 0;
  const total = week?.lectures.length ?? 0;
  // On phones, show the lectures either side of this one until "Show all" is pressed
  const near = (index: number) =>
    showAll || position < 0 || Math.abs(index - position) <= 1;
  const title = week ? splitWeekTitle(week.title).week : lecture.section.title;

  return (
    <aside
      aria-label="This week"
      className="flex flex-col gap-3 lg:sticky lg:top-6 lg:max-h-[calc(100vh-48px)]"
    >
      <section className="border-line flex min-h-0 flex-col overflow-hidden rounded-[10px] border bg-white">
        <div className="border-line-soft flex flex-col gap-2 border-b px-4 py-3 sm:px-5">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="font-display m-0 text-base leading-6 font-semibold">
              {weekIndex >= 0 ? `Week ${weekIndex + 1}` : "This week"}
            </h2>
            {week ? (
              <span className="text-ink-muted shrink-0 text-[13px]">
                {done} of {total} done
              </span>
            ) : null}
          </div>
          {title && !/^week\s*\d+$/i.test(title) ? (
            <p className="text-ink-muted m-0 text-[13px] [overflow-wrap:anywhere]">
              {title}
            </p>
          ) : null}
          {week ? (
            <ProgressBar
              value={total ? (done / total) * 100 : 0}
              label="This week's progress"
              size="sm"
            />
          ) : null}
        </div>
        <div className="min-h-0 overflow-y-auto">
          {!week ? (
            <div className="p-4">
              {outline.isError ? (
                <p className="text-ink-muted m-0 text-[13px]">
                  We couldn&apos;t load this week&apos;s lectures.
                </p>
              ) : (
                <LoadingBlock lines={2} label="Loading this week" />
              )}
            </div>
          ) : (
            <ol className="m-0 list-none p-0">
              {week.lectures.map((item, index) => {
                const current = item.id === lecture.id;
                const inner = (
                  <>
                    <LectureIcon
                      type={item.type}
                      completed={item.completed}
                      locked={item.locked}
                    />
                    <span className="min-w-0 flex-1 text-sm leading-5 [overflow-wrap:anywhere]">
                      {item.title}
                    </span>
                    <span className="text-ink-muted shrink-0 text-xs whitespace-nowrap">
                      {lectureMeta(item.type, item.durationSeconds)}
                    </span>
                  </>
                );
                const base =
                  "flex min-h-12 items-center gap-3 px-4 py-2.5 sm:px-5";
                return (
                  <li
                    key={item.id}
                    className={`border-line-soft border-b last:border-b-0 ${near(index) ? "" : "max-lg:hidden"}`}
                  >
                    {item.locked ? (
                      <div className={`${base} text-ink-muted`}>{inner}</div>
                    ) : (
                      <Link
                        href={`/lectures/${item.id}`}
                        aria-current={current ? "page" : undefined}
                        className={`${base} no-underline ${current ? "bg-action-soft text-action border-action border-l-[3px] pl-[13px] font-semibold sm:pl-[17px]" : "text-ink hover:bg-surface-sunken"}`}
                      >
                        {inner}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          )}
        </div>
        {week && total > 3 && !showAll ? (
          <button
            type="button"
            onClick={() => setShowAll(true)}
            className="text-action border-line-soft hover:bg-surface-sunken min-h-12 border-t text-[15px] font-semibold lg:hidden"
          >
            Show all {total} lectures
          </button>
        ) : null}
      </section>
      <Link
        href={`/courses/${courseKey}`}
        className="border-line text-ink hover:bg-surface-sunken flex h-12 items-center justify-between rounded-[10px] border bg-white px-4 text-[15px] font-semibold no-underline"
      >
        {data ? `All ${data.sections.length} weeks` : "All weeks"}
        <ChevronRight
          className="text-ink-muted size-5"
          strokeWidth={1.5}
          aria-hidden
        />
      </Link>
    </aside>
  );
}

function VideoState({ lecture }: { lecture: LectureDetail }) {
  if (lecture.videoStatus === "failed") {
    return (
      <Notice tone="danger" title="This video can't play right now.">
        We&apos;ve been told and are fixing it.{" "}
        <a
          href={supportLink(
            `Hello Tech Studio Academy, the video "${lecture.title}" will not play.`,
          )}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline"
        >
          Contact us
        </a>{" "}
        if it&apos;s still broken tomorrow.
      </Notice>
    );
  }
  return (
    <div className="bg-navy text-on-navy-muted flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl p-6 text-center">
      <Loader2 className="size-6 animate-spin" aria-hidden />
      <p className="m-0 max-w-[40ch] text-[15px] leading-6">
        This video is still being prepared. Check back in a few minutes.
      </p>
    </div>
  );
}

function CompleteButton({ lecture }: { lecture: LectureDetail }) {
  const complete = useCompleteLecture(lecture.id);
  const done = lecture.progress.completed || complete.isSuccess;
  if (done) {
    return (
      <span className="bg-ok-soft text-ok flex h-11 items-center gap-2 rounded-[10px] px-4 text-[15px] font-semibold">
        <CheckCircle2 className="size-5" strokeWidth={1.5} aria-hidden /> Done
      </span>
    );
  }
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => complete.mutate()}
        disabled={complete.isPending}
        className="bg-action hover:bg-action-hover flex h-11 items-center gap-2 rounded-[10px] px-4 text-[15px] font-semibold text-white disabled:opacity-70"
      >
        {complete.isPending ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : null}
        Mark as done
      </button>
      {complete.isError ? (
        <p role="alert" className="text-bad m-0 text-[13px]">
          {errorMessage(complete.error)}
        </p>
      ) : null}
    </div>
  );
}

export default function LecturePage() {
  const { id } = useParams<{ id: string }>();
  const welcome = useSearchParams().get("welcome") === "1";
  const { data: user } = useCurrentUser();
  const lecture = useLecture(id);
  const data = lecture.data;
  const track = Boolean(data?.enrolled);

  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto grid max-w-[1320px] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1fr)_360px]"
      >
        {lecture.isLoading ? (
          <LoadingBlock label="Loading the lecture" />
        ) : lecture.isError || !data ? (
          <div className="flex flex-col gap-4 lg:col-span-2">
            <Link
              href="/"
              className="text-action flex min-h-11 w-fit items-center gap-1 text-[15px] font-medium no-underline"
            >
              <ChevronLeft className="size-4" strokeWidth={1.5} aria-hidden />{" "}
              Home
            </Link>
            <ErrorBlock
              message={errorMessage(
                lecture.error,
                "We couldn't open this lecture.",
              )}
              onRetry={() => lecture.refetch()}
            />
          </div>
        ) : (
          <>
            <article className="flex min-w-0 flex-col gap-5">
              {welcome && data.enrolled ? (
                <Notice
                  tone="success"
                  title={`Welcome${user ? `, ${user.firstName}` : ""}. Your password is saved.`}
                >
                  This is the first lecture of {data.course.title}. Press play
                  to start.
                </Notice>
              ) : null}
              <nav
                aria-label="Breadcrumb"
                className="text-ink-muted flex flex-wrap items-center gap-1 text-[13px]"
              >
                <Link
                  href={`/courses/${data.course.slug ?? data.course.id}`}
                  className="text-action font-medium no-underline"
                >
                  {data.course.title}
                </Link>
                <ChevronRight
                  className="size-3.5"
                  strokeWidth={1.5}
                  aria-hidden
                />
                <span className="[overflow-wrap:anywhere]">
                  {splitWeekTitle(data.section.title).week}
                </span>
              </nav>
              {data.type === "video" ? (
                data.video ? (
                  <VideoPlayer key={data.id} lecture={data} track={track} />
                ) : (
                  <VideoState lecture={data} />
                )
              ) : null}
              <div className="flex flex-wrap items-start justify-between gap-4">
                <h1 className="font-display m-0 min-w-0 flex-1 text-[24px] leading-[32px] font-bold sm:text-[28px] sm:leading-[34px]">
                  {data.title}
                </h1>
                {data.type === "text" && track ? (
                  <CompleteButton lecture={data} />
                ) : null}
              </div>
              {!data.enrolled ? (
                <Notice tone="info" title="This is a free preview.">
                  Progress isn&apos;t saved for previews.
                </Notice>
              ) : data.type === "video" && !data.progress.completed ? (
                <p className="text-ink-muted m-0 text-[13px]">
                  Watch most of the video and it&apos;s marked as done for you.
                </p>
              ) : null}
              {data.body ? <LectureBody body={data.body} /> : null}
              <nav
                aria-label="Lecture navigation"
                className="border-line flex flex-wrap justify-between gap-3 border-t pt-5"
              >
                {data.previousLectureId ? (
                  <Link
                    href={`/lectures/${data.previousLectureId}`}
                    className="border-line text-ink flex h-11 items-center gap-1 rounded-[10px] border bg-white px-4 text-[15px] font-semibold no-underline"
                  >
                    <ChevronLeft
                      className="size-4"
                      strokeWidth={1.5}
                      aria-hidden
                    />{" "}
                    Previous
                  </Link>
                ) : (
                  <span />
                )}
                {data.nextLectureId ? (
                  <Link
                    href={`/lectures/${data.nextLectureId}`}
                    className="bg-action hover:bg-action-hover flex h-11 items-center gap-1 rounded-[10px] px-4 text-[15px] font-semibold text-white no-underline"
                  >
                    Next lecture{" "}
                    <ChevronRight
                      className="size-4"
                      strokeWidth={1.5}
                      aria-hidden
                    />
                  </Link>
                ) : (
                  <Link
                    href={`/courses/${data.course.slug ?? data.course.id}`}
                    className="border-line text-ink flex h-11 items-center rounded-[10px] border bg-white px-4 text-[15px] font-semibold no-underline"
                  >
                    Back to course
                  </Link>
                )}
              </nav>
            </article>
            <WeekSidebar lecture={data} />
          </>
        )}
      </main>
    </>
  );
}
