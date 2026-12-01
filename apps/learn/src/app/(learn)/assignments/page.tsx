"use client";

import { ChevronRight, ClipboardList, FileQuestion } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";

import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { SiteHeader } from "@/components/site-header";
import { errorMessage } from "@/lib/http/http";
import {
  dueLabel,
  matchesFilter,
  type WorkFilter,
  type WorkItem,
} from "@/lib/work";
import { StatePill } from "@/components/work-state";
import { useWork } from "@/services/learn/learn.queries";

const card =
  "border-line rounded-[10px] border bg-white shadow-[0_1px_2px_rgba(11,27,51,0.08)]";

const FILTERS: [WorkFilter, string][] = [
  ["todo", "To do"],
  ["handed_in", "Handed in"],
  ["marked", "Marked"],
  ["all", "All"],
];

function Row({ item }: { item: WorkItem }) {
  const Icon = item.kind === "quiz" ? FileQuestion : ClipboardList;
  return (
    <li>
      <Link
        href={`/assignments/${item.id}`}
        className="text-ink flex items-start gap-3 px-4 py-3 no-underline hover:bg-surface-sunken"
      >
        <Icon
          className="text-ink-muted mt-0.5 size-5 shrink-0"
          strokeWidth={1.5}
          aria-hidden
        />
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="text-[15px] leading-[22px] font-semibold [overflow-wrap:anywhere]">
            {item.title}
          </span>
          <span className="text-ink-muted text-[13px] leading-[18px] [overflow-wrap:anywhere]">
            {item.kind === "quiz"
              ? `Quiz · ${item.questionCount} ${item.questionCount === 1 ? "question" : "questions"}`
              : "Assignment"}
            {item.week ? ` · week ${item.week.number}` : ""} ·{" "}
            {item.state === "marked"
              ? `${item.mark} of ${item.maxMarks}`
              : `due ${dueLabel(item.dueDate, item.dueTime)}`}
          </span>
          <span>
            <StatePill item={item} />
          </span>
        </span>
        <ChevronRight
          className="text-ink-muted mt-0.5 size-5 shrink-0"
          strokeWidth={1.5}
          aria-hidden
        />
      </Link>
    </li>
  );
}

function AssignmentsView() {
  const work = useWork();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const requested = params.get("show") as WorkFilter | null;
  const filter: WorkFilter = FILTERS.some(([f]) => f === requested)
    ? (requested as WorkFilter)
    : "todo";
  const items = work.data ?? [];
  const shown = items.filter((i) => matchesFilter(i, filter));
  const courses = [...new Set(items.map((i) => i.course.title))];
  const count = (f: WorkFilter) =>
    items.filter((i) => matchesFilter(i, f)).length;

  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex max-w-[720px] flex-col gap-6 px-4 py-6 sm:px-6 sm:py-8"
      >
        <div className="flex flex-col gap-1">
          <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold">
            Assignments
          </h1>
          {courses.length ? (
            <p className="text-ink-muted m-0 text-[13px] [overflow-wrap:anywhere]">
              {courses.join(" · ")}
            </p>
          ) : null}
        </div>

        {work.isLoading ? (
          <LoadingBlock label="Loading your assignments" />
        ) : work.isError ? (
          <ErrorBlock
            message={errorMessage(
              work.error,
              "We couldn't load your assignments.",
            )}
            onRetry={() => work.refetch()}
          />
        ) : items.length === 0 ? (
          <div className={`${card} flex flex-col items-start gap-3 p-6`}>
            <ClipboardList
              className="text-ink-muted size-6"
              strokeWidth={1.5}
              aria-hidden
            />
            <p className="m-0 text-[15px] leading-6">
              No assignments or quizzes yet. When your tutor sets one, it shows
              here and on Home.
            </p>
          </div>
        ) : (
          <>
            <nav aria-label="Show" className="flex flex-wrap gap-2">
              {FILTERS.map(([value, label]) => (
                <Link
                  key={value}
                  href={
                    value === "todo" ? pathname : `${pathname}?show=${value}`
                  }
                  replace
                  aria-current={filter === value ? "page" : undefined}
                  className={`inline-flex min-h-11 items-center rounded-md border px-3.5 text-[15px] font-semibold no-underline ${filter === value ? "border-navy bg-navy text-white" : "border-line text-ink bg-white"}`}
                >
                  {label}{" "}
                  <span className="ml-1.5 tabular-nums opacity-80">
                    {count(value)}
                  </span>
                </Link>
              ))}
            </nav>
            {shown.length ? (
              <ul
                aria-label={FILTERS.find(([f]) => f === filter)?.[1]}
                className={`${card} divide-line m-0 list-none divide-y overflow-hidden p-0`}
              >
                {shown.map((item) => (
                  <Row key={item.id} item={item} />
                ))}
              </ul>
            ) : (
              <p className="text-ink-muted m-0 text-[15px]">
                {filter === "todo"
                  ? "Nothing to do right now. Well done."
                  : filter === "handed_in"
                    ? "Nothing waiting to be marked."
                    : filter === "marked"
                      ? "Nothing marked yet."
                      : ""}
                {filter !== "all" ? (
                  <>
                    {" "}
                    <button
                      type="button"
                      className="text-action font-semibold"
                      onClick={() => router.replace(`${pathname}?show=all`)}
                    >
                      See all
                    </button>
                  </>
                ) : null}
              </p>
            )}
          </>
        )}
      </main>
    </>
  );
}

export default function AssignmentsPage() {
  return (
    <Suspense>
      <AssignmentsView />
    </Suspense>
  );
}
