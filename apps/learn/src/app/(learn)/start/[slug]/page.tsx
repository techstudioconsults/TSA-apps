"use client";

import { ChevronRight, Loader2 } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";

import { Notice } from "@/components/notice";
import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { SiteHeader } from "@/components/site-header";
import { formatDate } from "@/lib/format";
import { errorMessage } from "@/lib/http/http";
import { courseHref, groupWeeks, splitWeekTitle, weekRange } from "@/lib/weeks";
import { useCurrentUser } from "@/services/auth/auth.queries";
import {
  useChooseStart,
  useCourseOutline,
} from "@/services/learn/learn.queries";

const card =
  "border-line rounded-[10px] border bg-white shadow-[0_1px_2px_rgba(11,27,51,0.08)]";

/**
 * Asked once, on first login, of students imported from Thinkific: their progress could
 * not be moved, so they pick the week they had reached. Every lecture before it is marked as done.
 */
export default function ChooseStartPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { data: user } = useCurrentUser();
  const outline = useCourseOutline(slug);
  const choose = useChooseStart(slug);
  const [picked, setPicked] = useState<string | null>(null);

  const start = async (sectionId: string) => {
    setPicked(sectionId);
    try {
      const updated = await choose.mutateAsync(sectionId);
      router.replace(
        updated.nextLectureId ? `/lectures/${updated.nextLectureId}` : "/",
      );
    } catch {
      setPicked(null);
    }
  };

  const data = outline.data;
  const sections = data?.sections ?? [];
  const totalLectures = sections.reduce((sum, s) => sum + s.lectures.length, 0);
  // Every week except week 1 (it has its own button), keeping the course's week numbers
  const groups = groupWeeks(sections)
    .map((group) => ({
      ...group,
      weeks: group.weeks.filter((week) => week.number > 1),
    }))
    .filter((group) => group.weeks.length > 0);
  const busy = choose.isPending || picked !== null;

  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex max-w-[1040px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-10"
      >
        {outline.isLoading ? (
          <LoadingBlock label="Loading your course" />
        ) : outline.isError || !data ? (
          <ErrorBlock
            message={errorMessage(
              outline.error,
              "We couldn't load your course.",
            )}
            onRetry={() => outline.refetch()}
          />
        ) : !data.enrolment?.active ? (
          <Notice
            tone="caution"
            title="You can't choose a start week for this course."
          >
            Your access has ended or you aren&apos;t enrolled.{" "}
            <Link href="/">Go to Home</Link>.
          </Notice>
        ) : (
          <>
            <div className="flex max-w-[640px] flex-col gap-2">
              <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold tracking-[-0.01em]">
                Welcome back{user ? `, ${user.firstName}` : ""}
              </h1>
              <p className="m-0 text-[15px] leading-6">
                Your programme is {data.course.title}: {sections.length} weeks
                and {totalLectures} lectures.{" "}
                {data.enrolment.expiresAt
                  ? `Your access runs until ${formatDate(data.enrolment.expiresAt)}.`
                  : "Your access has no end date."}
              </p>
            </div>

            {choose.isError ? (
              <Notice
                tone="danger"
                role="alert"
                title="We couldn't save your choice."
              >
                {errorMessage(choose.error)}
              </Notice>
            ) : null}

            <div className="flex flex-wrap items-start gap-6">
              <section
                aria-labelledby="start-heading"
                className={`${card} flex min-w-0 flex-[1_1_300px] flex-col gap-3 p-5`}
              >
                <h2
                  id="start-heading"
                  className="font-display m-0 text-xl leading-7 font-bold"
                >
                  Where do you want to start?
                </h2>
                <p className="text-ink-muted m-0 text-[13px] leading-[18px]">
                  Your progress on the old site could not be moved. Pick the
                  week you reached and every lecture before it is marked as
                  done. You can still rewatch them any time.
                </p>
                {sections[0] ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => start(sections[0].id)}
                      className="bg-action hover:bg-action-hover flex h-12 items-center justify-center gap-2 rounded-[10px] px-5 text-[15px] font-semibold text-white disabled:opacity-70"
                    >
                      {picked === sections[0].id ? (
                        <Loader2 className="size-5 animate-spin" aria-hidden />
                      ) : null}
                      Start at week 1
                    </button>
                    <span className="text-ink-muted text-[13px] [overflow-wrap:anywhere]">
                      {splitWeekTitle(sections[0].title).week} ·{" "}
                      {sections[0].lectures.length} lectures
                    </span>
                  </>
                ) : null}
              </section>

              {groups.length ? (
                <section
                  aria-labelledby="pick-heading"
                  className={`${card} flex min-w-0 flex-[999_1_480px] flex-col gap-5 p-5`}
                >
                  <h2
                    id="pick-heading"
                    className="font-display m-0 text-xl leading-7 font-bold"
                  >
                    Or jump to the week you reached
                  </h2>
                  {groups.map((group) => (
                    <div
                      key={`${group.part}-${group.weeks[0].number}`}
                      className="flex flex-col gap-2"
                    >
                      {group.part ? (
                        <h3 className="text-ink-muted m-0 text-[13px] leading-[18px] font-medium">
                          {group.part} · {weekRange(group)}
                        </h3>
                      ) : null}
                      <ul className="m-0 grid list-none grid-cols-1 gap-2 p-0 sm:grid-cols-2">
                        {group.weeks.map(({ section }) => (
                          <li key={section.id}>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => start(section.id)}
                              className="border-line hover:border-action hover:bg-action-soft text-ink flex min-h-14 w-full items-center gap-3 rounded-md border bg-white px-3 py-2.5 text-left disabled:opacity-70"
                            >
                              <span className="flex min-w-0 flex-1 flex-col">
                                <span className="text-[15px] leading-[22px] font-semibold [overflow-wrap:anywhere]">
                                  {splitWeekTitle(section.title).week}
                                </span>
                                <span className="text-ink-muted text-[13px]">
                                  {section.lectures.length}{" "}
                                  {section.lectures.length === 1
                                    ? "lecture"
                                    : "lectures"}
                                </span>
                              </span>
                              {picked === section.id ? (
                                <Loader2
                                  className="text-action size-5 animate-spin"
                                  aria-label="Saving"
                                />
                              ) : (
                                <ChevronRight
                                  className="text-ink-muted size-5 shrink-0"
                                  strokeWidth={1.5}
                                  aria-hidden
                                />
                              )}
                            </button>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </section>
              ) : null}
            </div>
            <p className="text-ink-muted m-0 text-[13px]">
              Not sure?{" "}
              <Link href={courseHref(data.course)}>
                Look through all the weeks first
              </Link>
              .
            </p>
          </>
        )}
      </main>
    </>
  );
}
