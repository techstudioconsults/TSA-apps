"use client";

import { ExternalLink, Loader2, Plus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useRef, useState } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components";
import { ErrorEmptyState } from "@workspace/ui/lib";
import { dueLabel } from "@/lib/class-time";
import { lastSeen } from "@/lib/student-status";
import {
  useAskToResubmitMutation,
  useAssignmentsQuery,
  useCertificateRulesQuery,
  useMarkingQueueQuery,
  useMarkMutation,
  usePublishAssignmentMutation,
  useSetCertificateRuleMutation,
  useSubmissionQuery,
} from "@/services/assignments/assignments.queries";
import type { CertificateRuleRow } from "@/services/assignments/assignments.types";
import { RoleGate } from "../learning/_components/role-gate";
import { StatusPill } from "../learning/_components/status-pill";
import { useStaffRole } from "../learning/_components/use-staff-role";
import { apiError, formatDate } from "../learning/_components/utils";

const card = "bg-background flex min-w-0 flex-col gap-3 rounded-lg border p-5";
const field =
  "border-input bg-background h-10 w-full min-w-0 rounded-md border px-3 text-sm";
const area =
  "border-input bg-background w-full min-w-0 rounded-md border px-3 py-2 text-sm";
const primaryBtn =
  "bg-primary text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold no-underline disabled:opacity-60";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold disabled:opacity-50";
const smallBtn =
  "hover:bg-muted inline-flex h-9 items-center rounded-md border px-3 text-xs font-semibold whitespace-nowrap no-underline disabled:opacity-50";

type Tab = "marking" | "all" | "certificates";

// ---------------------------------------------------------------------------
// Marking

function MarkingPanel({
  id,
  onDone,
  focusOnLoad,
}: {
  id: string;
  onDone: () => void;
  focusOnLoad: boolean;
}) {
  const uid = useId();
  const sub = useSubmissionQuery(id);
  const markIt = useMarkMutation();
  const resubmit = useAskToResubmitMutation();
  const [mark, setMark] = useState("");
  const [feedback, setFeedback] = useState("");
  const [error, setError] = useState<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // After a mark is saved, focus moves to the next piece of work for keyboard users
  const loaded = Boolean(sub.data);
  useEffect(() => {
    if (focusOnLoad && loaded) heading.current?.focus();
  }, [focusOnLoad, loaded]);

  if (sub.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading the work"
        className="bg-muted h-80 animate-pulse rounded-lg"
      />
    );
  if (sub.isError || !sub.data)
    return <ErrorEmptyState onRetry={sub.refetch} />;
  const s = sub.data;
  const a = s.assignment;

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(mark);
    if (
      mark.trim() === "" ||
      !Number.isInteger(value) ||
      value < 0 ||
      value > a.maxMarks
    ) {
      setError(`Enter a whole number from 0 to ${a.maxMarks}.`);
      document.getElementById(`${uid}-mark`)?.focus();
      return;
    }
    setError(null);
    try {
      await markIt.mutateAsync({ id: s.id, mark: value, feedback });
      toast.success(
        `${s.student.name}: ${value} of ${a.maxMarks}${value >= a.passMark ? ", passed" : ", not passed yet"}.`,
      );
      onDone();
    } catch (err) {
      setError(apiError(err));
    }
  };
  const sendBack = async () => {
    if (!feedback.trim()) {
      setError("Write what they should change in the feedback box first.");
      document.getElementById(`${uid}-feedback`)?.focus();
      return;
    }
    setError(null);
    try {
      await resubmit.mutateAsync({ id: s.id, feedback });
      toast.success(`Sent back to ${s.student.name} with your notes.`);
      onDone();
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <section aria-labelledby={`${uid}-h`} className={card}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2
            id={`${uid}-h`}
            ref={heading}
            tabIndex={-1}
            className="text-lg font-semibold outline-none [overflow-wrap:anywhere]"
          >
            {a.title}
          </h2>
          <p className="text-muted-foreground text-sm [overflow-wrap:anywhere]">
            {s.student.name} · {a.course.title}
            {a.week ? ` · week ${a.week.number}` : ""} · handed in{" "}
            {formatDate(s.submittedAt)}
          </p>
        </div>
        {s.late ? (
          <StatusPill tone="warning">Late</StatusPill>
        ) : (
          <StatusPill tone="success">On time</StatusPill>
        )}
      </div>
      <div className="flex flex-col gap-3 border-t pt-3">
        {s.link ? (
          <div>
            <p className="text-muted-foreground text-xs">Their work</p>
            <a
              href={s.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-primary inline-flex min-h-11 items-center gap-1 font-semibold [overflow-wrap:anywhere] hover:underline"
            >
              {s.link}{" "}
              <ExternalLink className="size-3.5 shrink-0" aria-hidden />
            </a>
          </div>
        ) : null}
        {s.text ? (
          <div>
            <p className="text-muted-foreground text-xs">What they typed</p>
            <div className="bg-muted/40 max-h-80 overflow-y-auto rounded-md p-3 text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
              {s.text}
            </div>
          </div>
        ) : null}
        {s.note ? (
          <div>
            <p className="text-muted-foreground text-xs">Their note to you</p>
            <p className="text-sm whitespace-pre-wrap [overflow-wrap:anywhere]">
              {s.note}
            </p>
          </div>
        ) : null}
        {a.instructions ? (
          <details className="text-sm">
            <summary className="text-primary min-h-11 cursor-pointer py-2 font-semibold">
              The instructions you set
            </summary>
            <p className="whitespace-pre-wrap">{a.instructions}</p>
          </details>
        ) : null}
      </div>
      <form
        onSubmit={save}
        noValidate
        className="flex flex-col gap-4 border-t pt-4"
      >
        <div className="flex max-w-[220px] flex-col gap-1.5">
          <label htmlFor={`${uid}-mark`} className="text-sm font-medium">
            Mark, out of {a.maxMarks}
          </label>
          <input
            id={`${uid}-mark`}
            inputMode="numeric"
            autoComplete="off"
            value={mark}
            onChange={(e) => setMark(e.target.value)}
            className={field}
            aria-describedby={`${uid}-pass`}
          />
          <p id={`${uid}-pass`} className="text-muted-foreground text-xs">
            {a.passMark} or more passes
          </p>
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${uid}-feedback`} className="text-sm font-medium">
            Feedback the student will read
          </label>
          <textarea
            id={`${uid}-feedback`}
            rows={5}
            maxLength={10000}
            value={feedback}
            onChange={(e) => setFeedback(e.target.value)}
            className={area}
            placeholder="What they did well, and one thing to fix."
          />
        </div>
        {error ? (
          <p role="alert" className="text-sm text-red-700">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={markIt.isPending || resubmit.isPending}
            className={primaryBtn}
          >
            {markIt.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}{" "}
            Save mark and go to the next
          </button>
          <button
            type="button"
            disabled={markIt.isPending || resubmit.isPending}
            onClick={sendBack}
            className={secondaryBtn}
          >
            Ask them to resubmit
          </button>
        </div>
      </form>
    </section>
  );
}

function MarkingTab({
  selected,
  select,
}: {
  selected: string | null;
  select: (id: string | null) => void;
}) {
  const queue = useMarkingQueueQuery();
  const items = queue.data ?? [];
  const current = items.find((i) => i.id === selected) ?? items[0] ?? null;
  const [focusNext, setFocusNext] = useState(false);
  const emptyHeading = useRef<HTMLHeadingElement>(null);
  const empty = queue.isSuccess && items.length === 0;
  // Marking the last piece of work: focus the "Nothing to mark" message
  useEffect(() => {
    if (focusNext && empty) emptyHeading.current?.focus();
  }, [focusNext, empty]);

  if (queue.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading work to mark"
        className="bg-muted h-60 animate-pulse rounded-lg"
      />
    );
  if (queue.isError) return <ErrorEmptyState onRetry={queue.refetch} />;
  if (!items.length)
    return (
      <section className={`${card} max-w-[640px]`}>
        <h2
          ref={emptyHeading}
          tabIndex={-1}
          className="text-base font-semibold outline-none"
        >
          Nothing to mark
        </h2>
        <p className="text-muted-foreground text-sm">
          When students hand in assignments, they wait here, oldest first.
          Quizzes mark themselves.
        </p>
      </section>
    );

  return (
    <div className="flex flex-wrap items-start gap-4">
      <section
        aria-labelledby="queue-h"
        className="bg-background min-w-0 flex-[1_1_280px] rounded-lg border"
      >
        <div className="flex items-baseline justify-between gap-2 border-b px-4 py-3">
          <h2 id="queue-h" className="text-sm font-semibold">
            To mark ({items.length})
          </h2>
          <span className="text-muted-foreground text-xs">Oldest first</span>
        </div>
        <ul className="m-0 list-none p-0">
          {items.map((item) => {
            const on = item.id === current?.id;
            return (
              <li key={item.id} className="border-t first:border-t-0">
                <button
                  type="button"
                  onClick={() => {
                    setFocusNext(false);
                    select(item.id);
                  }}
                  aria-current={on ? "true" : undefined}
                  className={`flex w-full flex-col items-start gap-0.5 px-4 py-3 text-left ${on ? "bg-primary/10" : "hover:bg-muted"}`}
                >
                  <span className="font-semibold [overflow-wrap:anywhere]">
                    {item.studentName}
                  </span>
                  <span
                    className={`text-xs [overflow-wrap:anywhere] ${on ? "text-foreground" : "text-muted-foreground"}`}
                  >
                    {item.assignmentTitle} ·{" "}
                    {lastSeen(item.submittedAt).toLowerCase()}
                    {item.late ? " · late" : ""}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
      <div className="min-w-0 flex-[2_1_440px]">
        {current ? (
          <MarkingPanel
            key={current.id}
            id={current.id}
            focusOnLoad={focusNext}
            onDone={() => {
              setFocusNext(true);
              const next = items.find((i) => i.id !== current.id);
              select(next?.id ?? null);
            }}
          />
        ) : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// All work

function AllWorkTab() {
  const list = useAssignmentsQuery();
  const publish = usePublishAssignmentMutation();
  const items = list.data ?? [];
  if (list.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading work"
        className="bg-muted h-60 animate-pulse rounded-lg"
      />
    );
  if (list.isError) return <ErrorEmptyState onRetry={list.refetch} />;
  if (!items.length)
    return (
      <section className={`${card} max-w-[640px]`}>
        <h2 className="text-base font-semibold">
          No assignments or quizzes yet
        </h2>
        <p className="text-muted-foreground text-sm">
          Create one for a course. It stays a draft until you publish it.
        </p>
        <Link href="/assignments/new" className={`${primaryBtn} w-fit`}>
          <Plus className="size-4" aria-hidden /> Create assignment or quiz
        </Link>
      </section>
    );
  return (
    <div className="bg-background relative overflow-x-auto rounded-lg border">
      <table className="w-full min-w-[820px] text-sm">
        <caption className="sr-only">Assignments and quizzes</caption>
        <thead>
          <tr className="text-muted-foreground text-left">
            <th scope="col" className="px-4 py-3 font-medium">
              Title
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Course
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Due
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Handed in
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              Status
            </th>
            <th scope="col" className="px-4 py-3">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((a) => (
            <tr key={a.id} className="border-t align-top">
              <td className="max-w-[260px] px-4 py-3">
                <Link
                  href={`/assignments/${a.id}`}
                  className="text-primary font-semibold [overflow-wrap:anywhere] hover:underline"
                >
                  {a.title}
                </Link>
                <div className="text-muted-foreground text-xs">
                  {a.kind === "quiz"
                    ? `Quiz · ${a.questionCount} ${a.questionCount === 1 ? "question" : "questions"}`
                    : `Assignment · out of ${a.maxMarks}`}
                </div>
              </td>
              <td className="max-w-[220px] px-4 py-3">
                <span className="line-clamp-2">{a.course.title}</span>
                <span className="text-muted-foreground text-xs">
                  {a.week ? `Week ${a.week.number}` : "No week"}
                </span>
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                {dueLabel(a.dueDate, a.dueTime)}
              </td>
              <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                {a.counts.handedIn} of {a.counts.students}
                {a.counts.toMark ? (
                  <div className="text-xs font-semibold text-amber-800">
                    {a.counts.toMark} to mark
                  </div>
                ) : null}
              </td>
              <td className="px-4 py-3">
                {a.published ? (
                  <StatusPill tone="success">Published</StatusPill>
                ) : (
                  <StatusPill tone="neutral">Draft</StatusPill>
                )}
              </td>
              <td className="px-4 py-3">
                <div className="flex justify-end gap-2">
                  {!a.published ? (
                    <button
                      type="button"
                      className={smallBtn}
                      disabled={publish.isPending}
                      aria-label={`Publish ${a.title}`}
                      onClick={async () => {
                        try {
                          await publish.mutateAsync({
                            id: a.id,
                            published: true,
                          });
                          toast.success(
                            `${a.title} published. Students can see it now.`,
                          );
                        } catch (err) {
                          toast.error(apiError(err));
                        }
                      }}
                    >
                      Publish
                    </button>
                  ) : null}
                  <Link
                    href={`/assignments/${a.id}`}
                    className={smallBtn}
                    aria-label={`Edit ${a.title}`}
                  >
                    Edit
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Certificates

function RuleDialog({
  row,
  onClose,
}: {
  row: CertificateRuleRow;
  onClose: () => void;
}) {
  const save = useSetCertificateRuleMutation();
  const [lectures, setLectures] = useState(row.rule.requireAllLectures);
  const [work, setWork] = useState(row.rule.requireAllWork);
  const [error, setError] = useState<string | null>(null);
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Certificate for {row.course.title}</DialogTitle>
          <DialogDescription>
            A student gets the certificate as soon as they have done everything
            ticked. Changing this never takes back a certificate already given.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!lectures && !work) return setError("Tick at least one.");
            setError(null);
            try {
              await save.mutateAsync({
                courseId: row.course.id,
                requireAllLectures: lectures,
                requireAllWork: work,
              });
              toast.success("Certificate rule saved.");
              onClose();
            } catch (err) {
              setError(apiError(err));
            }
          }}
          className="flex flex-col gap-3"
        >
          <fieldset className="m-0 flex flex-col border-0 p-0">
            <legend className="mb-1 text-sm font-medium">A student must</legend>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={lectures}
                onChange={(e) => setLectures(e.target.checked)}
              />{" "}
              Watch every lecture
            </label>
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={work}
                onChange={(e) => setWork(e.target.checked)}
              />{" "}
              Pass every published assignment and quiz
            </label>
          </fieldset>
          {error ? (
            <p role="alert" className="text-sm text-red-700">
              {error}
            </p>
          ) : null}
          <DialogFooter className="gap-2">
            <button type="button" onClick={onClose} className={secondaryBtn}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={save.isPending}
              className={primaryBtn}
            >
              {save.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}{" "}
              Save rule
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function CertificatesTab({ isAdmin }: { isAdmin: boolean }) {
  const rules = useCertificateRulesQuery();
  const [editing, setEditing] = useState<CertificateRuleRow | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  if (rules.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading certificate rules"
        className="bg-muted h-40 animate-pulse rounded-lg"
      />
    );
  if (rules.isError) return <ErrorEmptyState onRetry={rules.refetch} />;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-muted-foreground max-w-[720px] text-sm">
        Students see their progress toward the certificate on their Account
        page. It is issued automatically with a code anyone can check
        {isAdmin ? "" : ". Admins change these rules"}.
      </p>
      <div className="bg-background relative overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[640px] text-sm">
          <caption className="sr-only">Certificate rules</caption>
          <thead>
            <tr className="text-muted-foreground text-left">
              <th scope="col" className="px-4 py-3 font-medium">
                Course
              </th>
              <th scope="col" className="px-4 py-3 font-medium">
                A student gets the certificate when
              </th>
              <th scope="col" className="px-4 py-3 text-right font-medium">
                Issued
              </th>
              {isAdmin ? (
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              ) : null}
            </tr>
          </thead>
          <tbody>
            {(rules.data ?? []).map((row) => (
              <tr key={row.course.id} className="border-t">
                <td className="px-4 py-3 font-semibold">{row.course.title}</td>
                <td className="px-4 py-3">{row.rule.text}</td>
                <td className="px-4 py-3 text-right tabular-nums">
                  {row.issued}
                </td>
                {isAdmin ? (
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      className={smallBtn}
                      aria-label={`Change the certificate rule for ${row.course.title}`}
                      onClick={(e) => {
                        returnTo.current = e.currentTarget;
                        setEditing(row);
                      }}
                    >
                      Change rule
                    </button>
                  </td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing ? (
        <RuleDialog
          key={editing.course.id}
          row={editing}
          onClose={() => {
            setEditing(null);
            requestAnimationFrame(() => returnTo.current?.focus());
          }}
        />
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------

function AssignmentsView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { canManageEnrolments: isAdmin } = useStaffRole();
  const queue = useMarkingQueueQuery();
  const requested = params.get("tab") as Tab | null;
  const tab: Tab =
    requested === "all" ||
    requested === "certificates" ||
    requested === "marking"
      ? requested
      : "marking";
  const go = (next: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    router.replace(`${pathname}?${sp.toString()}`);
  };
  const tabs: [Tab, string][] = [
    ["marking", `To mark${queue.data ? ` (${queue.data.length})` : ""}`],
    ["all", "All work"],
    ["certificates", "Certificates"],
  ];

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-bold">Assignments</h1>
          <p className="text-muted-foreground text-sm">
            {isAdmin
              ? "Every course's assignments and quizzes, marking, and what earns a certificate."
              : "Set work for your courses and mark what comes in."}
          </p>
        </div>
        <Link href="/assignments/new" className={primaryBtn}>
          <Plus className="size-4" aria-hidden /> Create assignment or quiz
        </Link>
      </div>
      <nav
        aria-label="Assignment views"
        className="flex flex-wrap gap-1 border-b"
      >
        {tabs.map(([value, label]) => (
          <Link
            key={value}
            href={`${pathname}?tab=${value}`}
            replace
            aria-current={tab === value ? "page" : undefined}
            className={`-mb-px inline-flex min-h-11 items-center border-b-2 px-3 text-sm font-semibold no-underline ${tab === value ? "border-primary text-primary" : "text-muted-foreground border-transparent hover:text-foreground"}`}
          >
            {label}
          </Link>
        ))}
      </nav>
      {tab === "marking" ? (
        <MarkingTab
          selected={params.get("s")}
          select={(id) => go({ tab: "marking", s: id })}
        />
      ) : tab === "all" ? (
        <AllWorkTab />
      ) : (
        <CertificatesTab isAdmin={isAdmin} />
      )}
    </div>
  );
}

export default function AssignmentsPage() {
  return (
    <RoleGate allow="content">
      <Suspense>
        <AssignmentsView />
      </Suspense>
    </RoleGate>
  );
}
