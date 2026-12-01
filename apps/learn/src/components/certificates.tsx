"use client";

import { Award } from "lucide-react";
import Link from "next/link";

import { ErrorBlock, LoadingBlock } from "@/components/page-state";
import { ProgressBar } from "@/components/progress-bar";
import { formatDate } from "@/lib/format";
import { errorMessage } from "@/lib/http/http";
import { useCertificates } from "@/services/learn/learn.queries";

/** Each course's certificate: earned (with its code), or what's left to do. */
export function Certificates({ className }: { className: string }) {
  const certs = useCertificates();
  return (
    <section aria-labelledby="certificates-heading" className={className}>
      <h2
        id="certificates-heading"
        className="font-display m-0 text-xl leading-7 font-bold"
      >
        Certificates
      </h2>
      {certs.isLoading ? (
        <LoadingBlock label="Loading your certificates" lines={2} />
      ) : certs.isError ? (
        <ErrorBlock
          message={errorMessage(
            certs.error,
            "We couldn't load your certificates.",
          )}
          onRetry={() => certs.refetch()}
        />
      ) : !certs.data?.length ? (
        <p className="text-ink-muted m-0 text-[15px]">
          Certificates appear here for the courses you can open.
        </p>
      ) : (
        <ul className="divide-line m-0 flex list-none flex-col divide-y p-0">
          {certs.data.map((c) => {
            const lecturePct = c.lectures.total
              ? Math.round((c.lectures.done / c.lectures.total) * 100)
              : 0;
            return (
              <li
                key={c.course.id}
                className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <span className="text-[15px] font-semibold [overflow-wrap:anywhere]">
                    {c.course.title}
                  </span>
                  {c.certificate ? (
                    <span className="bg-ok-soft text-ok inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[12px] font-semibold">
                      <Award
                        className="size-3.5"
                        strokeWidth={1.5}
                        aria-hidden
                      />{" "}
                      Earned
                    </span>
                  ) : (
                    <span className="bg-surface-sunken text-ink-muted inline-flex rounded-full px-2 py-0.5 text-[12px] font-semibold">
                      Not yet
                    </span>
                  )}
                </div>
                {c.certificate ? (
                  <>
                    <p className="text-ink-muted m-0 text-[13px]">
                      Issued {formatDate(c.certificate.issuedAt)} · certificate
                      number{" "}
                      <span className="text-ink font-semibold tracking-wide">
                        {c.certificate.code}
                      </span>
                    </p>
                    <Link
                      href={`/verify/${c.certificate.code}`}
                      className="text-action inline-flex min-h-11 w-fit items-center text-[15px] font-semibold no-underline"
                    >
                      View and print your certificate
                    </Link>
                  </>
                ) : (
                  <>
                    <p className="text-ink-muted m-0 text-[13px] leading-[18px]">
                      You get your certificate when {c.rule.text}.
                    </p>
                    {c.rule.requireAllLectures ? (
                      <div className="flex flex-col gap-1">
                        <ProgressBar
                          value={lecturePct}
                          label={`Lectures watched in ${c.course.title}`}
                          size="sm"
                        />
                        <span className="text-ink-muted text-[13px] tabular-nums">
                          {c.lectures.done} of {c.lectures.total} lectures
                          watched
                        </span>
                      </div>
                    ) : null}
                    {c.rule.requireAllWork && c.work.total ? (
                      <span className="text-ink-muted text-[13px] tabular-nums">
                        {c.work.passed} of {c.work.total} assignments and
                        quizzes passed ·{" "}
                        <Link
                          href="/assignments"
                          className="text-action font-semibold no-underline"
                        >
                          See them
                        </Link>
                      </span>
                    ) : null}
                  </>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
