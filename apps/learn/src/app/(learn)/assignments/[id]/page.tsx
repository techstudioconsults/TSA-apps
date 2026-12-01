"use client";

import { ChevronLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useRef, useState } from "react";

import { Notice } from "@/components/notice";
import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { SiteHeader } from "@/components/site-header";
import {
  AssignmentForm,
  MarkCard,
  QuizResults,
  QuizRunner,
} from "@/components/work-forms";
import { StatePill } from "@/components/work-state";
import { supportLink } from "@/lib/config";
import { formatDate } from "@/lib/format";
import { errorMessage, isNotFound } from "@/lib/http/http";
import { dueLabel } from "@/lib/work";
import { useWorkItem } from "@/services/learn/learn.queries";

const card =
  "border-line flex flex-col gap-3 rounded-[10px] border bg-white p-4 shadow-[0_1px_2px_rgba(11,27,51,0.08)] sm:p-5";

export default function AssignmentPage() {
  const { id } = useParams<{ id: string }>();
  const work = useWorkItem(id);
  const [message, setMessage] = useState<string | null>(null);
  const status = useRef<HTMLDivElement>(null);
  const w = work.data;

  const done = (text: string) => {
    setMessage(text);
    // Bring the confirmation into view and to screen readers
    requestAnimationFrame(() => {
      status.current?.focus();
      status.current?.scrollIntoView({ block: "center" });
    });
  };

  return (
    <>
      <SiteHeader />
      <main
        id="main"
        className="mx-auto flex max-w-[720px] flex-col gap-5 px-4 py-6 sm:px-6 sm:py-8"
      >
        <Link
          href="/assignments"
          className="text-action -ml-1 inline-flex min-h-11 w-fit items-center gap-1 text-[15px] font-semibold no-underline"
        >
          <ChevronLeft className="size-5" strokeWidth={1.5} aria-hidden />{" "}
          Assignments
        </Link>

        {work.isLoading ? (
          <LoadingBlock label="Loading the assignment" />
        ) : work.isError || !w ? (
          isNotFound(work.error) ? (
            <Notice tone="info" title="This isn't available">
              It may have been removed, or your access to the course has ended.{" "}
              <Link href="/assignments" className="text-action font-semibold">
                See your assignments
              </Link>
            </Notice>
          ) : (
            <ErrorBlock
              message={errorMessage(work.error, "We couldn't load this.")}
              onRetry={() => work.refetch()}
            />
          )
        ) : (
          <>
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-2">
                <span className="bg-action-soft text-ink inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold">
                  {w.kind === "quiz" ? "Quiz" : "Assignment"}
                </span>
                <StatePill
                  item={{
                    state: w.state,
                    passed: w.submission?.passed ?? null,
                    overdue: w.overdue && w.state !== "marked",
                  }}
                />
              </div>
              <h1 className="font-display m-0 text-[28px] leading-[34px] font-bold text-balance [overflow-wrap:anywhere]">
                {w.title}
              </h1>
              <p className="text-ink-muted m-0 text-[13px] leading-[18px] [overflow-wrap:anywhere]">
                {w.course.title}
                {w.week ? ` · week ${w.week.number}` : ""} · due{" "}
                {dueLabel(w.dueDate, w.dueTime)}
              </p>
            </div>

            <div
              ref={status}
              tabIndex={-1}
              className="outline-none"
              aria-live="polite"
            >
              {message ? (
                <Notice tone="success" role="status">
                  {message}
                </Notice>
              ) : null}
            </div>

            {w.state === "resubmit" && w.submission?.feedback ? (
              <Notice
                tone="caution"
                title={`${w.submission.markedBy ?? "Your tutor"} asked you to change it`}
              >
                <span className="whitespace-pre-wrap">
                  {w.submission.feedback}
                </span>
              </Notice>
            ) : null}
            {w.overdue && w.state !== "marked" && w.state !== "submitted" ? (
              <Notice tone="caution" title="The due time has passed">
                You can still hand it in. It will be marked late.
              </Notice>
            ) : null}

            {w.state === "marked" ? <MarkCard work={w} /> : null}

            <section aria-labelledby="todo-h" className={card}>
              <h2
                id="todo-h"
                className="font-display m-0 text-lg font-semibold"
              >
                {w.kind === "quiz" ? "About this quiz" : "What to do"}
              </h2>
              {w.instructions ? (
                <p className="m-0 text-[15px] leading-6 whitespace-pre-wrap [overflow-wrap:anywhere]">
                  {w.instructions}
                </p>
              ) : null}
              <p className="text-ink-muted m-0 text-[13px]">
                {w.kind === "quiz"
                  ? `${w.questions.length} multiple-choice ${w.questions.length === 1 ? "question" : "questions"}. ${w.passMark} right to pass. One attempt, marked as soon as you finish.`
                  : `Marked out of ${w.maxMarks}. ${w.passMark} or more passes.`}
              </p>
            </section>

            {w.kind === "quiz" ? (
              w.state === "marked" ? (
                <QuizResults work={w} />
              ) : (
                <QuizRunner key={w.state} work={w} onDone={done} />
              )
            ) : w.state === "marked" ? (
              <section aria-labelledby="sent-h" className={card}>
                <h2
                  id="sent-h"
                  className="font-display m-0 text-lg font-semibold"
                >
                  What you handed in
                </h2>
                {w.submission?.link ? (
                  <a
                    href={w.submission.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-action inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold [overflow-wrap:anywhere]"
                  >
                    {w.submission.link}{" "}
                    <ExternalLink className="size-4 shrink-0" aria-hidden />
                  </a>
                ) : null}
                {w.submission?.text ? (
                  <p className="m-0 text-[15px] whitespace-pre-wrap [overflow-wrap:anywhere]">
                    {w.submission.text}
                  </p>
                ) : null}
                {w.submission?.note ? (
                  <p className="text-ink-muted m-0 text-[13px] whitespace-pre-wrap [overflow-wrap:anywhere]">
                    Your note: {w.submission.note}
                  </p>
                ) : null}
                <p className="text-ink-muted m-0 text-[13px]">
                  Handed in {formatDate(w.submission?.submittedAt)}
                  {w.submission?.late ? ", late" : ""}
                </p>
              </section>
            ) : (
              <>
                {w.state === "submitted" ? (
                  <Notice
                    tone="info"
                    title={`Handed in ${formatDate(w.submission?.submittedAt)}${w.submission?.late ? ", late" : ""}`}
                  >
                    Waiting for your tutor to mark it. You can still send a new
                    version below.
                  </Notice>
                ) : null}
                <AssignmentForm
                  key={`${w.state}-${w.submission?.savedAt ?? ""}`}
                  work={w}
                  onDone={done}
                />
              </>
            )}

            <a
              href={supportLink(
                `Hello, I have a question about "${w.title}" in ${w.course.title}.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="text-action inline-flex min-h-11 w-fit items-center text-[15px] font-semibold no-underline"
            >
              Ask a question on WhatsApp
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </>
        )}
      </main>
    </>
  );
}
