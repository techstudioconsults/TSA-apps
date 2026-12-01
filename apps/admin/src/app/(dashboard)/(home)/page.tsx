"use client";

import {
  AlertTriangle,
  ArrowRight,
  MessageCircle,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ErrorEmptyState } from "@workspace/ui/lib";
import { useCurrentUser } from "@/services/auth/auth.mutations";
import {
  useDashboardStudentsQuery,
  useTodayQuery,
} from "@/services/students/students.queries";
import { lagosToday, timeLabel } from "@/lib/class-time";
import { useLiveClassesQuery } from "@/services/live-classes/live-classes.queries";
import { useMarkingQueueQuery } from "@/services/assignments/assignments.queries";
import {
  useTutorStudentsQuery,
  useTutorTodayQuery,
} from "@/services/teaching/teaching.queries";
import { lastSeen, naira, whatsAppLink } from "@/lib/student-status";
import { useStaffRole } from "../learning/_components/use-staff-role";
import { Venue } from "../live-classes/_components/venue";
import { StatusPill, type PillTone } from "../learning/_components/status-pill";

const card = "bg-background flex flex-col rounded-lg border p-5";
const primaryBtn =
  "bg-primary text-primary-foreground inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold no-underline";

function todayLabel(now = new Date()) {
  return now.toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function Queue({
  title,
  value,
  text,
  href,
  action,
  tone,
  tag,
}: {
  title: string;
  value: React.ReactNode;
  text: string;
  href: string;
  action: string;
  tone: PillTone;
  tag: string;
}) {
  return (
    <section aria-label={title} className={`${card} gap-1`}>
      <div className="flex items-start justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        <StatusPill tone={tone}>{tag}</StatusPill>
      </div>
      <p className="text-3xl font-semibold tabular-nums">{value}</p>
      <p className="text-muted-foreground min-h-10 text-sm">{text}</p>
      <Link
        href={href}
        className="text-primary mt-1 inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold hover:underline"
      >
        {action} <ArrowRight className="size-4" aria-hidden />
      </Link>
    </section>
  );
}

function Step({
  label,
  value,
  of,
}: {
  label: string;
  value: number;
  of: number;
}) {
  const percent = of ? Math.round((value / of) * 100) : 0;
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="font-semibold tabular-nums">
          {value}{" "}
          <span className="text-muted-foreground font-normal">
            ({percent}%)
          </span>
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-primary/10 h-2 rounded-full"
      >
        <div
          className="bg-primary h-2 rounded-full"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

interface QuietRow {
  id: string;
  user: { firstName: string; lastName: string; email: string };
  whatsAppNumber: string;
  access: { course: { title: string } } | null;
  progress?: { completedLectures: number; totalLectures: number };
  lastActivityAt: string | null;
}

/** The five students quiet the longest, with a WhatsApp nudge. Shared by the admin and tutor Today. */
function QuietTable({
  title,
  quiet,
  studentHref,
  seeAllHref,
}: {
  title: string;
  quiet: {
    data?: { items: QuietRow[] };
    isLoading: boolean;
    isError: boolean;
    refetch: () => unknown;
  };
  studentHref: (id: string) => string;
  seeAllHref: string;
}) {
  const rows = quiet.data?.items ?? [];
  return (
    <section aria-labelledby="quiet-heading" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="quiet-heading" className="text-lg font-semibold">
          {title}
        </h2>
        <Link
          href={seeAllHref}
          className="text-primary text-sm font-semibold hover:underline"
        >
          See all
        </Link>
      </div>
      <div className="bg-background relative overflow-x-auto rounded-lg border">
        {quiet.isError ? (
          <ErrorEmptyState onRetry={quiet.refetch} />
        ) : (
          <table className="w-full min-w-[640px] text-sm">
            <thead>
              <tr className="text-muted-foreground text-left">
                <th scope="col" className="px-4 py-3 font-medium">
                  Student
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Programme
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Progress
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Last active
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Message</span>
                </th>
              </tr>
            </thead>
            <tbody aria-busy={quiet.isLoading}>
              {quiet.isLoading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6">
                    <div className="bg-muted h-5 animate-pulse rounded" />
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="text-muted-foreground px-4 py-8 text-center"
                  >
                    Nobody has gone quiet. Everyone with access has watched
                    something in the last 14 days.
                  </td>
                </tr>
              ) : (
                rows.map((s) => {
                  const name = `${s.user.firstName} ${s.user.lastName}`;
                  const wa = whatsAppLink(
                    s.whatsAppNumber,
                    `Hello ${s.user.firstName}, this is Tech Studio Academy. We noticed you haven't watched a lecture in a while. Can we help?`,
                  );
                  return (
                    <tr key={s.id} className="border-t">
                      <td className="px-4 py-3">
                        <Link
                          href={studentHref(s.id)}
                          className="text-primary font-semibold hover:underline"
                        >
                          {name}
                        </Link>
                        <div className="text-muted-foreground text-xs">
                          {s.user.email}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        {s.access?.course.title ?? "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                        {s.progress
                          ? `${s.progress.completedLectures} of ${s.progress.totalLectures} lectures`
                          : "—"}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {lastSeen(s.lastActivityAt)}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {wa ? (
                          <a
                            href={wa}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`Message ${name} on WhatsApp`}
                            className="hover:bg-muted inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold whitespace-nowrap"
                          >
                            <MessageCircle className="size-3.5" aria-hidden />{" "}
                            Message
                          </a>
                        ) : null}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function AdminToday() {
  const today = useTodayQuery();
  const d = today.data;

  if (today.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading today's numbers"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="bg-muted h-40 animate-pulse rounded-lg" />
        ))}
      </div>
    );
  if (today.isError || !d) return <ErrorEmptyState onRetry={today.refetch} />;

  const inv = d.importedInvites;
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Queue
          title="Not set up yet"
          value={d.students.notSetUp}
          tag="Needs a nudge"
          tone="warning"
          text="Have access but haven't chosen a password. Imported students get invites at 9:00 AM WAT each day."
          href="/students?status=not_set_up"
          action="See who"
        />
        <Queue
          title="Not started"
          value={d.students.notStarted}
          tag="Needs a nudge"
          tone="warning"
          text="Set up their account but haven't opened a lecture yet."
          href="/students?status=not_started"
          action="See who"
        />
        <Queue
          title="Gone quiet"
          value={d.students.goneQuiet}
          tag="Needs a nudge"
          tone="warning"
          text={`Were watching, but nothing in the last ${d.rules.quietDays} days.`}
          href="/students?status=gone_quiet&sort=last_active"
          action="See who"
        />
        <Queue
          title="Access ending"
          value={d.students.accessEnding}
          tag="Renewals"
          tone="info"
          text={`Access ends within the next ${d.rules.accessEndingDays} days.`}
          href="/students?status=access_ending"
          action="See who"
        />
        <Queue
          title="Balances owed"
          value={naira.format(d.payments.amountOwed)}
          tag="Money"
          tone="danger"
          text={`${d.payments.studentsOwing} ${d.payments.studentsOwing === 1 ? "student owes" : "students owe"} part of their cohort fee.`}
          href="/students?payment=owed"
          action="See who"
        />
        <Queue
          title="Videos"
          value={d.videos.failed ? d.videos.failed : d.videos.ready}
          tag={d.videos.failed ? "Needs fixing" : "All ready"}
          tone={d.videos.failed ? "danger" : "success"}
          text={
            d.videos.failed
              ? `${d.videos.failed} failed to process. ${d.videos.processing} still processing.`
              : `Lecture videos ready to play${d.videos.processing ? `; ${d.videos.processing} still processing` : ""}.`
          }
          href="/learning"
          action="Open course content"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <section aria-labelledby="invites-heading" className={`${card} gap-4`}>
          <div className="flex flex-col gap-1">
            <h2 id="invites-heading" className="text-base font-semibold">
              Students moved from Thinkific
            </h2>
            <p className="text-muted-foreground text-sm">
              {inv.total} imported students still have access.
            </p>
          </div>
          <Step label="Invited" value={inv.invited} of={inv.total} />
          <Step label="Password set" value={inv.passwordSet} of={inv.total} />
          <Step label="Watched a lecture" value={inv.watched} of={inv.total} />
        </section>
        <section aria-labelledby="people-heading" className={`${card} gap-3`}>
          <h2 id="people-heading" className="text-base font-semibold">
            Everyone with access
          </h2>
          <p className="text-3xl font-semibold tabular-nums">
            {d.students.withAccess}
          </p>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            <dt className="text-muted-foreground">Active this fortnight</dt>
            <dd className="text-right font-semibold tabular-nums">
              {d.students.active}
            </dd>
            <dt className="text-muted-foreground">Finished their course</dt>
            <dd className="text-right font-semibold tabular-nums">
              {d.students.finished}
            </dd>
            <dt className="text-muted-foreground">All students on record</dt>
            <dd className="text-right font-semibold tabular-nums">
              {d.students.total}
            </dd>
          </dl>
          <Link
            href="/students"
            className="text-primary inline-flex min-h-11 w-fit items-center gap-1 text-sm font-semibold hover:underline"
          >
            Open Students <ArrowRight className="size-4" aria-hidden />
          </Link>
        </section>
      </div>

      <ClassesToday title="Live classes today" showTutor />
      <QuietList />
    </>
  );
}

/** Today's live classes (tutors: theirs), soonest first. */
function ClassesToday({
  title,
  showTutor = false,
}: {
  title: string;
  showTutor?: boolean;
}) {
  const today = lagosToday();
  const classes = useLiveClassesQuery({ from: today, to: today });
  const items = classes.data?.classes ?? [];
  return (
    <section
      aria-labelledby="classes-today-heading"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="classes-today-heading" className="text-lg font-semibold">
          {title}
        </h2>
        <Link
          href="/live-classes"
          className="text-primary text-sm font-semibold hover:underline"
        >
          All classes
        </Link>
      </div>
      <div className="bg-background rounded-lg border">
        {classes.isError ? (
          <ErrorEmptyState onRetry={classes.refetch} />
        ) : classes.isLoading ? (
          <div
            role="status"
            aria-label="Loading today's classes"
            className="p-4"
          >
            <div className="bg-muted h-5 animate-pulse rounded" />
          </div>
        ) : items.length === 0 ? (
          <p className="text-muted-foreground px-4 py-6 text-sm">
            No live classes today.
          </p>
        ) : (
          <ul className="m-0 list-none p-0">
            {items.map((c) => (
              <li
                key={c.id}
                className="flex flex-wrap items-start gap-x-6 gap-y-1 border-t px-4 py-3 first:border-t-0"
              >
                <span className="w-24 shrink-0 font-semibold tabular-nums">
                  {timeLabel(c.time)} WAT
                </span>
                <span className="flex min-w-0 flex-[2_1_220px] flex-col">
                  <span className="font-semibold [overflow-wrap:anywhere]">
                    {c.topic}
                  </span>
                  <span className="text-muted-foreground text-xs [overflow-wrap:anywhere]">
                    {c.cohort.title}
                    {showTutor
                      ? c.tutor
                        ? ` · with ${c.tutor.name}`
                        : " · no tutor yet"
                      : ""}
                  </span>
                </span>
                <span className="min-w-0 flex-[1_1_160px] text-sm">
                  <Venue item={c} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}

function QuietList() {
  const quiet = useDashboardStudentsQuery({
    status: "gone_quiet",
    sort: "last_active",
    page: 1,
    limit: 5,
  });
  return (
    <QuietTable
      title="Gone quiet the longest"
      quiet={quiet}
      studentHref={(id) => `/students/${id}`}
      seeAllHref="/students?status=gone_quiet&sort=last_active"
    />
  );
}

function TutorToday() {
  const today = useTutorTodayQuery();
  const hasCourses = (today.data?.courses ?? 0) > 0;
  const quiet = useTutorStudentsQuery(
    { status: "gone_quiet", sort: "last_active", page: 1, limit: 5 },
    hasCourses,
  );
  const marking = useMarkingQueueQuery(hasCourses);
  const toMark = marking.data ?? [];
  const oldestDays = toMark[0]
    ? Math.max(
        0,
        Math.floor(
          (Date.now() - new Date(toMark[0].submittedAt).getTime()) / 86_400_000,
        ),
      )
    : 0;

  if (today.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading today's numbers"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3"
      >
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="bg-muted h-40 animate-pulse rounded-lg" />
        ))}
      </div>
    );
  if (today.isError || !today.data)
    return <ErrorEmptyState onRetry={today.refetch} />;

  const d = today.data;
  if (!hasCourses)
    return (
      <section className={`${card} max-w-[640px] gap-2`}>
        <h2 className="text-base font-semibold">
          No courses assigned to you yet
        </h2>
        <p className="text-muted-foreground text-sm">
          Once an admin assigns your courses on the Staff page, your students
          and lectures appear here.
        </p>
      </section>
    );

  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Queue
          title="Waiting to be marked"
          value={marking.isLoading ? "…" : toMark.length}
          tag="Marking"
          tone="info"
          text={
            toMark.length
              ? `The oldest has waited ${oldestDays === 0 ? "less than a day" : oldestDays === 1 ? "1 day" : `${oldestDays} days`}.`
              : "Nothing waiting. Quizzes mark themselves."
          }
          href="/assignments?tab=marking"
          action={toMark.length ? "Start marking" : "See assignments"}
        />
        <Queue
          title="Falling behind"
          value={d.students.goneQuiet}
          tag="Needs a nudge"
          tone="warning"
          text={`Your students with no lecture watched in the last ${d.rules.quietDays} days.`}
          href="/my-students?status=gone_quiet&sort=last_active"
          action="See who"
        />
        <Queue
          title="Not started"
          value={d.students.notStarted}
          tag="Needs a nudge"
          tone="warning"
          text="Set up their account but haven't opened a lecture yet."
          href="/my-students?status=not_started"
          action="See who"
        />
        <Queue
          title="Your students"
          value={d.students.withAccess}
          tag={`${d.courses} ${d.courses === 1 ? "course" : "courses"}`}
          tone="info"
          text={`${d.students.active} active in the last ${d.rules.quietDays} days · ${d.students.finished} finished.`}
          href="/my-courses"
          action="Open my courses"
        />
      </div>
      <ClassesToday title="Your classes today" />
      <QuietTable
        title="Falling behind the longest"
        quiet={quiet}
        studentHref={(id) => `/my-students/${id}`}
        seeAllHref="/my-students?status=gone_quiet&sort=last_active"
      />
    </>
  );
}

export default function TodayPage() {
  const { data: me } = useCurrentUser();
  const { isLoading, canManageEnrolments, canManageContent } = useStaffRole();
  // Dates differ between server and browser; render them in the browser only
  const [date, setDate] = useState("");
  useEffect(() => setDate(todayLabel()), []);
  const ready = Boolean(date) && !isLoading;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-bold">Today</h1>
          <p className="text-muted-foreground min-h-5 text-sm">
            {date}
            {date && me?.data?.firstName
              ? ` · welcome back, ${me.data.firstName}`
              : ""}
          </p>
        </div>
        {ready && canManageEnrolments ? (
          <Link href="/students?add=1" className={primaryBtn}>
            <UserPlus className="size-4" aria-hidden /> Add student
          </Link>
        ) : null}
      </div>
      {!ready ? (
        <div
          role="status"
          aria-label="Loading"
          className="bg-muted h-40 animate-pulse rounded-lg"
        />
      ) : canManageEnrolments ? (
        <AdminToday />
      ) : canManageContent ? (
        <TutorToday />
      ) : (
        <div className={`${card} max-w-[640px] gap-2`}>
          <AlertTriangle className="text-muted-foreground size-5" aria-hidden />
          <p className="text-sm">
            Your account doesn&apos;t have a dashboard yet. Ask a super admin
            for access.
          </p>
        </div>
      )}
    </div>
  );
}
