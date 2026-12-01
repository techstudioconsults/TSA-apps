"use client";

import { ChevronRight, Loader2, MessageCircle, Wallet } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useId, useRef, useState } from "react";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@workspace/ui/components";
import { ErrorEmptyState } from "@workspace/ui/lib";
import { queryKeys } from "@/lib/react-query/query-keys";
import {
  lastSeen,
  naira,
  PAYMENT,
  STATUS,
  whatsAppLink,
} from "@/lib/student-status";
import { useUpdateEnrolmentMutation } from "@/services/learning/learning.queries";
import {
  useRecordPaymentMutation,
  useStudentDetailQuery,
} from "@/services/students/students.queries";
import type {
  PaymentMethod,
  StudentDetail,
  StudentEnrolment,
} from "@/services/students/students.types";
import { RoleGate } from "../../learning/_components/role-gate";
import { StatusPill } from "../../learning/_components/status-pill";
import {
  apiError,
  formatDate,
  fromDateInput,
  toDateInput,
} from "../../learning/_components/utils";
import { ResendLinkButton } from "../_components/resend-link-button";

const card = "bg-background flex min-w-0 flex-col gap-3 rounded-lg border p-5";
const field =
  "border-input bg-background h-10 w-full min-w-0 rounded-md border px-3 text-sm";
const primaryBtn =
  "bg-primary text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-60";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold disabled:opacity-50";
const METHOD: Record<PaymentMethod, string> = {
  transfer: "Bank transfer",
  cash: "Cash",
  pos: "POS",
};

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-sm">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="m-0 text-right [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

function WeekStrip({ enrolment }: { enrolment: StudentEnrolment }) {
  if (!enrolment.weeks.length) return null;
  const finished = enrolment.weeks.filter(
    (w) => w.total > 0 && w.done === w.total,
  ).length;
  return (
    <div className="flex flex-col gap-2">
      <ol
        aria-label={`${finished} of ${enrolment.weeks.length} weeks finished`}
        className="m-0 flex list-none gap-1 p-0"
      >
        {enrolment.weeks.map((week, index) => {
          const state =
            week.total > 0 && week.done === week.total
              ? "done"
              : week.done > 0
                ? "started"
                : "none";
          return (
            <li
              key={week.id}
              title={`Week ${index + 1}: ${week.done} of ${week.total} lectures`}
              className={`h-6 min-w-0 flex-1 rounded-sm ${state === "done" ? "bg-primary" : state === "started" ? "bg-primary/40" : "bg-primary/10"}`}
            >
              <span className="sr-only">
                Week {index + 1}: {week.done} of {week.total} lectures
              </span>
            </li>
          );
        })}
      </ol>
      <p className="text-muted-foreground text-xs">
        {enrolment.weeks.length} weeks · dark is finished, light is started,
        pale is not started
      </p>
    </div>
  );
}

function ProgressCard({
  enrolment,
  cohortTitle,
}: {
  enrolment: StudentEnrolment;
  cohortTitle?: string | null;
}) {
  const p = enrolment.progress;
  return (
    <section
      aria-label={`Progress in ${enrolment.courseTitle}`}
      className={card}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-base font-semibold [overflow-wrap:anywhere]">
            {enrolment.courseTitle}
          </h2>
          {cohortTitle ? (
            <p className="text-muted-foreground text-xs">{cohortTitle}</p>
          ) : null}
        </div>
        {enrolment.completedAt ? (
          <StatusPill tone="success">Finished</StatusPill>
        ) : null}
      </div>
      <div
        role="progressbar"
        aria-label={`${enrolment.courseTitle} progress`}
        aria-valuenow={p.percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="bg-primary/10 h-2 rounded-full"
      >
        <div
          className="bg-primary h-2 rounded-full"
          style={{ width: `${p.percent}%` }}
        />
      </div>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        <span className="tabular-nums">
          {p.completedLectures} of {p.totalLectures} lectures done ({p.percent}
          %)
        </span>
        <span className="text-muted-foreground">
          Last active: {lastSeen(p.lastActivityAt).toLowerCase()}
        </span>
      </div>
      <WeekStrip enrolment={enrolment} />
    </section>
  );
}

function AccessCard({
  enrolment,
  studentName,
  onChanged,
}: {
  enrolment: StudentEnrolment;
  studentName: string;
  onChanged: () => void;
}) {
  const uid = useId();
  const update = useUpdateEnrolmentMutation(enrolment.courseId);
  const [editing, setEditing] = useState(false);
  const [confirmRevoke, setConfirmRevoke] = useState(false);
  const [noEnd, setNoEnd] = useState(!enrolment.expiresAt);
  const [end, setEnd] = useState(toDateInput(enrolment.expiresAt));

  const revoked = enrolment.status === "revoked";
  const ended =
    !revoked &&
    !enrolment.active &&
    enrolment.expiresAt &&
    new Date(enrolment.expiresAt) <= new Date();
  const tone = revoked ? "danger" : enrolment.active ? "success" : "neutral";
  const label = revoked
    ? "Revoked"
    : enrolment.active
      ? "Active"
      : ended
        ? "Ended"
        : "Starts later";

  const run = async (
    payload: { status?: "active" | "revoked"; expiresAt?: string | null },
    done: string,
  ) => {
    try {
      await update.mutateAsync({ enrolmentId: enrolment.id, ...payload });
      toast.success(done);
      setEditing(false);
      setConfirmRevoke(false);
      onChanged();
    } catch (err) {
      toast.error(apiError(err));
    }
  };

  return (
    <div className="py-3 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-2">
        <p className="text-sm font-semibold [overflow-wrap:anywhere]">
          {enrolment.courseTitle}
        </p>
        <StatusPill tone={tone}>{label}</StatusPill>
      </div>
      <p className="text-muted-foreground text-sm">
        {formatDate(enrolment.startsAt)} to{" "}
        {enrolment.expiresAt ? formatDate(enrolment.expiresAt) : "no end date"}
        {enrolment.source === "import" ? " · moved from Thinkific" : ""}
      </p>

      {editing ? (
        <form
          className="mt-3 flex flex-col gap-3"
          onSubmit={(e) => {
            e.preventDefault();
            if (!noEnd && !end) return;
            void run(
              { expiresAt: noEnd ? null : fromDateInput(end) },
              `Access dates saved for ${studentName}.`,
            );
          }}
        >
          <label className="flex min-h-10 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={noEnd}
              onChange={(e) => setNoEnd(e.target.checked)}
              className="size-4"
            />{" "}
            No end date
          </label>
          {!noEnd ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-end`} className="text-sm font-medium">
                Access ends on
              </label>
              <input
                id={`${uid}-end`}
                type="date"
                required
                value={end}
                onChange={(e) => setEnd(e.target.value)}
                className={field}
              />
            </div>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={update.isPending}
              className={primaryBtn}
            >
              {update.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}{" "}
              Save dates
            </button>
            <button
              type="button"
              onClick={() => setEditing(false)}
              className={secondaryBtn}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : confirmRevoke ? (
        <div
          role="alertdialog"
          aria-labelledby={`${uid}-revoke`}
          className="mt-3 flex flex-col gap-3 rounded-md border border-red-200 bg-red-50 p-3"
        >
          <p id={`${uid}-revoke`} className="text-sm text-red-900">
            Revoke {studentName}&apos;s access to {enrolment.courseTitle}? They
            won&apos;t be able to watch it until you restore it. Their progress
            is kept.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={update.isPending}
              onClick={() =>
                run({ status: "revoked" }, `Access revoked for ${studentName}.`)
              }
              className="inline-flex h-10 items-center gap-2 rounded-md bg-red-700 px-4 text-sm font-semibold text-white disabled:opacity-60"
            >
              {update.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}{" "}
              Revoke access
            </button>
            <button
              type="button"
              onClick={() => setConfirmRevoke(false)}
              className={secondaryBtn}
            >
              Keep access
            </button>
          </div>
        </div>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setEditing(true)}
            className={secondaryBtn}
            aria-label={`Change access dates for ${enrolment.courseTitle}`}
          >
            Change dates
          </button>
          {revoked ? (
            <button
              type="button"
              disabled={update.isPending}
              onClick={() =>
                run({ status: "active" }, `Access restored for ${studentName}.`)
              }
              className={secondaryBtn}
            >
              Restore access
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmRevoke(true)}
              className={`${secondaryBtn} border-red-300 text-red-700`}
              aria-label={`Revoke access to ${enrolment.courseTitle}`}
            >
              Revoke access
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function RecordPaymentDialog({
  student,
  open,
  onOpenChange,
  returnFocus,
}: {
  student: StudentDetail;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocus: React.RefObject<HTMLButtonElement | null>;
}) {
  const uid = useId();
  const record = useRecordPaymentMutation();
  const balance = student.payment.balance;
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [method, setMethod] = useState<PaymentMethod>("transfer");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const value = Number(amount.replace(/[,\s₦]/g, ""));
    if (!Number.isFinite(value) || value < 1)
      return setError("Enter the amount paid, in naira.");
    if (!Number.isInteger(value))
      return setError("Enter a whole number of naira.");
    if (value > balance)
      return setError(
        `That's more than the balance of ${naira.format(balance)}.`,
      );
    if (!date) return setError("Choose the payment date.");
    setError(null);
    try {
      await record.mutateAsync({
        studentId: student.id,
        amount: value,
        paymentMethod: method,
        paymentDate: date,
        comments: note,
      });
      toast.success(
        `${naira.format(value)} recorded for ${student.user.firstName}. Balance now ${naira.format(balance - value)}.`,
      );
      setAmount("");
      setNote("");
      onOpenChange(false);
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-md"
        onCloseAutoFocus={(e) => {
          // Back to "Record a payment", or the page heading once the balance is cleared
          e.preventDefault();
          (
            returnFocus.current ?? document.querySelector<HTMLElement>("h1")
          )?.focus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Record a payment</DialogTitle>
          <DialogDescription>
            {student.user.firstName} {student.user.lastName} owes{" "}
            {naira.format(balance)} of the {naira.format(student.payment.fee)}{" "}
            cohort fee.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-amount`} className="text-sm font-medium">
              Amount paid (₦)
            </label>
            <input
              id={`${uid}-amount`}
              inputMode="numeric"
              autoComplete="off"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={field}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${uid}-error` : undefined}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-date`} className="text-sm font-medium">
                Payment date
              </label>
              <input
                id={`${uid}-date`}
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={field}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor={`${uid}-method`} className="text-sm font-medium">
                Method
              </label>
              <select
                id={`${uid}-method`}
                value={method}
                onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                className={field}
              >
                <option value="transfer">Bank transfer</option>
                <option value="cash">Cash</option>
                <option value="pos">POS</option>
              </select>
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor={`${uid}-note`} className="text-sm font-medium">
              Note (optional)
            </label>
            <input
              id={`${uid}-note`}
              value={note}
              maxLength={500}
              onChange={(e) => setNote(e.target.value)}
              className={field}
              placeholder="e.g. second instalment"
            />
          </div>
          {error ? (
            <p
              id={`${uid}-error`}
              role="alert"
              className="text-sm text-red-700"
            >
              {error}
            </p>
          ) : null}
          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              className={secondaryBtn}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={record.isPending}
              className={primaryBtn}
            >
              {record.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}{" "}
              Record payment
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StudentView({ id }: { id: string }) {
  const client = useQueryClient();
  const detail = useStudentDetailQuery(id);
  const [paying, setPaying] = useState(false);
  const payButton = useRef<HTMLButtonElement>(null);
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
          We couldn&apos;t find that student
        </h1>
        <Link
          href="/students"
          className="text-primary text-sm font-semibold hover:underline"
        >
          Back to Students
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
    `Hello ${s.user.firstName}, this is Tech Studio Academy.`,
  );
  const refresh = () =>
    client.invalidateQueries({ queryKey: queryKeys.students.all });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <nav
          aria-label="Breadcrumb"
          className="text-muted-foreground flex items-center gap-1 text-sm"
        >
          <Link href="/students" className="text-primary hover:underline">
            Students
          </Link>
          <ChevronRight className="size-3.5" aria-hidden />
          <span className="truncate">{name}</span>
        </nav>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1
              tabIndex={-1}
              className="text-2xl font-bold outline-none [overflow-wrap:anywhere]"
            >
              {name}
            </h1>
            <p className="text-muted-foreground text-sm [overflow-wrap:anywhere]">
              {s.user.email} · WhatsApp {s.whatsAppNumber || "not given"}
              {s.knownAs && s.knownAs !== s.user.firstName
                ? ` · known as ${s.knownAs}`
                : ""}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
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
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          <span title={st.hint}>
            <StatusPill tone={st.tone}>{st.label}</StatusPill>
          </span>
          <StatusPill tone={PAYMENT[s.payment.state].tone}>
            {PAYMENT[s.payment.state].label}
          </StatusPill>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-4">
        <div className="flex min-w-0 flex-[2_1_440px] flex-col gap-4">
          {s.enrolments.length ? (
            s.enrolments.map((enrolment) => (
              <ProgressCard
                key={enrolment.id}
                enrolment={enrolment}
                cohortTitle={
                  enrolment.cohortId === s.cohort?.id ? s.cohort?.title : null
                }
              />
            ))
          ) : (
            <section className={card}>
              <h2 className="text-base font-semibold">No course access</h2>
              <p className="text-muted-foreground text-sm">
                {s.user.firstName} isn&apos;t enrolled in any course. Give
                access from Course access.
              </p>
              <Link
                href="/enrolments"
                className="text-primary w-fit text-sm font-semibold hover:underline"
              >
                Open Course access
              </Link>
            </section>
          )}
        </div>

        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <section aria-labelledby="account-heading" className={card}>
            <h2 id="account-heading" className="text-base font-semibold">
              Learning account
            </h2>
            <dl className="m-0 flex flex-col gap-2">
              <Row label="Password">
                {s.account.passwordSet
                  ? `Set ${formatDate(s.account.passwordChangedAt)}`
                  : "Not set up yet"}
              </Row>
              <Row label="Last link sent">
                {s.account.lastLinkSentAt
                  ? formatDate(s.account.lastLinkSentAt)
                  : "Never"}
              </Row>
              {!s.account.passwordSet ? (
                <Row label="Link still works">
                  {s.account.hasWorkingLink ? "Yes" : "No"}
                </Row>
              ) : null}
              <Row label="Added">{formatDate(s.createdAt)}</Row>
            </dl>
            <div>
              <ResendLinkButton student={s} />
            </div>
          </section>

          <section aria-labelledby="payment-heading" className={card}>
            <h2 id="payment-heading" className="text-base font-semibold">
              Payment
            </h2>
            {s.payment.fee === 0 ? (
              <p className="text-muted-foreground text-sm">
                {s.cohort
                  ? `${s.cohort.title} has no fee.`
                  : "No cohort, so no fee."}
              </p>
            ) : (
              <dl className="m-0 flex flex-col gap-2">
                <Row label="Cohort fee">{naira.format(s.payment.fee)}</Row>
                <Row label="Paid">{naira.format(s.payment.paid)}</Row>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-sm font-semibold">Balance</dt>
                  <dd
                    className={`m-0 text-2xl font-semibold tabular-nums ${s.payment.balance > 0 ? "text-red-700" : "text-emerald-700"}`}
                  >
                    {naira.format(s.payment.balance)}
                  </dd>
                </div>
              </dl>
            )}
            {s.payments.length ? (
              <ul
                aria-label="Payments"
                className="m-0 flex list-none flex-col gap-2 border-t p-0 pt-3"
              >
                {s.payments.map((p) => (
                  <li key={p.id} className="text-sm">
                    <div className="flex justify-between gap-3">
                      <span>{formatDate(p.paymentDate ?? p.createdAt)}</span>
                      <span className="font-semibold tabular-nums">
                        {naira.format(p.amount)}
                      </span>
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {METHOD[p.method] ?? p.method}
                      {p.recordedBy ? ` · recorded by ${p.recordedBy}` : ""}
                      {p.comments ? ` · ${p.comments}` : ""}
                    </div>
                  </li>
                ))}
              </ul>
            ) : null}
            {s.payment.balance > 0 ? (
              <button
                ref={payButton}
                type="button"
                onClick={() => setPaying(true)}
                className={primaryBtn}
              >
                <Wallet className="size-4" aria-hidden /> Record a payment
              </button>
            ) : null}
          </section>

          {s.enrolments.length ? (
            <section aria-labelledby="access-heading" className={card}>
              <h2 id="access-heading" className="text-base font-semibold">
                Course access
              </h2>
              <div className="flex flex-col divide-y">
                {s.enrolments.map((enrolment) => (
                  <AccessCard
                    key={`${enrolment.id}-${enrolment.status}-${enrolment.expiresAt}`}
                    enrolment={enrolment}
                    studentName={s.user.firstName}
                    onChanged={refresh}
                  />
                ))}
              </div>
            </section>
          ) : null}

          <section aria-labelledby="kin-heading" className={card}>
            <h2 id="kin-heading" className="text-base font-semibold">
              Next of kin
            </h2>
            <dl className="m-0 flex flex-col gap-2">
              <Row label="Name">{s.nextOfKin.name || "—"}</Row>
              <Row label="Phone">{s.nextOfKin.phone || "—"}</Row>
              <Row label="Location">{s.nextOfKin.location || "—"}</Row>
            </dl>
          </section>
        </div>
      </div>

      {s.payment.balance > 0 ? (
        <RecordPaymentDialog
          student={s}
          open={paying}
          onOpenChange={setPaying}
          returnFocus={payButton}
        />
      ) : null}
    </div>
  );
}

export default function StudentPage() {
  const { id } = useParams<{ id: string }>();
  return (
    <RoleGate allow="enrolments">
      <StudentView id={id} />
    </RoleGate>
  );
}
