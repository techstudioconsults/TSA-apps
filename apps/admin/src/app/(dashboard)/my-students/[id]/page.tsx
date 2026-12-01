"use client";

import { ChevronRight, MessageCircle } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { ErrorEmptyState } from "@workspace/ui/lib";
import { STATUS, whatsAppLink } from "@/lib/student-status";
import { useTutorStudentQuery } from "@/services/teaching/teaching.queries";
import { RoleGate } from "../../learning/_components/role-gate";
import { StatusPill } from "../../learning/_components/status-pill";
import { apiError, formatDate } from "../../learning/_components/utils";
import { ProgressCard } from "../../students/_components/progress-card";
import { StudentWork } from "../../students/_components/work-table";

const card = "bg-background flex min-w-0 flex-col gap-3 rounded-lg border p-5";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold no-underline";

/** One student as their tutor sees them: contact, status and progress on the tutor's courses. */
function TutorStudentView({ id }: { id: string }) {
  const detail = useTutorStudentQuery(id);
  const s = detail.data;

  if (detail.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading the student"
        className="bg-muted h-60 animate-pulse rounded-lg"
      />
    );
  if (detail.isError || !s) {
    const notFound = apiError(detail.error).toLowerCase().includes("not found");
    return notFound ? (
      <div className={`${card} max-w-[640px]`}>
        <h1 className="text-lg font-semibold">
          That student isn&apos;t on your courses
        </h1>
        <p className="text-muted-foreground text-sm">
          They may have moved course, or the link is wrong.
        </p>
        <Link
          href="/my-students"
          className="text-primary text-sm font-semibold hover:underline"
        >
          Back to My students
        </Link>
      </div>
    ) : (
      <ErrorEmptyState onRetry={detail.refetch} />
    );
  }

  const name = `${s.user.firstName} ${s.user.lastName}`.trim();
  const st = STATUS[s.status];
  const wa = whatsAppLink(
    s.whatsAppNumber,
    `Hello ${s.user.firstName}, this is your tutor at Tech Studio Academy.`,
  );

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <nav
          aria-label="Breadcrumb"
          className="text-muted-foreground flex items-center gap-1 text-sm"
        >
          <Link href="/my-students" className="text-primary hover:underline">
            My students
          </Link>
          <ChevronRight className="size-3.5 shrink-0" aria-hidden />
          <span className="truncate">{name}</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold [overflow-wrap:anywhere]">
              {name}
            </h1>
            <p className="text-muted-foreground text-sm [overflow-wrap:anywhere]">
              {s.user.email}
              {s.cohort ? ` · ${s.cohort.title}` : ""}
            </p>
          </div>
          {wa ? (
            <a
              href={wa}
              target="_blank"
              rel="noopener noreferrer"
              className={secondaryBtn}
            >
              <MessageCircle className="size-4" aria-hidden /> Message on
              WhatsApp
            </a>
          ) : null}
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <span title={st.hint}>
            <StatusPill tone={st.tone}>{st.label}</StatusPill>
          </span>
          {!s.user.passwordSet ? (
            <span className="text-muted-foreground text-sm">
              Hasn&apos;t set a password yet. An admin can resend the link.
            </span>
          ) : null}
        </div>
      </div>

      <div className="flex max-w-[900px] flex-col gap-4">
        {s.enrolments.map((enrolment) => (
          <div key={enrolment.id} className="flex flex-col gap-1">
            <ProgressCard enrolment={enrolment} />
            <p className="text-muted-foreground px-1 text-xs">
              Access {formatDate(enrolment.startsAt)} to{" "}
              {enrolment.expiresAt
                ? formatDate(enrolment.expiresAt)
                : "no end date"}
              {enrolment.status === "revoked" ? " · revoked by an admin" : ""}
            </p>
          </div>
        ))}
        <StudentWork studentId={s.id} />
      </div>
    </div>
  );
}

export default function TutorStudentPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RoleGate allow="content">
      <TutorStudentView id={id} />
    </RoleGate>
  );
}
