"use client";

import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  Trash2,
} from "lucide-react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useId, useRef, useState } from "react";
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
import {
  addDays,
  dayLabel,
  endTime,
  isDate,
  lagosToday,
  LENGTHS,
  lengthLabel,
  mondayOf,
  rangeLabel,
  timeLabel,
} from "@/lib/class-time";
import {
  useCreateLiveClassMutation,
  useDeleteLiveClassMutation,
  useLiveClassCohortsQuery,
  useLiveClassesQuery,
  useUpdateLiveClassMutation,
} from "@/services/live-classes/live-classes.queries";
import type {
  LiveClass,
  LiveClassChanges,
  NewLiveClass,
} from "@/services/live-classes/live-classes.types";
import { useStaffQuery } from "@/services/staff/staff.queries";
import { RoleGate } from "../learning/_components/role-gate";
import { StatusPill } from "../learning/_components/status-pill";
import { useStaffRole } from "../learning/_components/use-staff-role";
import { apiError } from "../learning/_components/utils";
import { Venue } from "./_components/venue";

const field =
  "border-input bg-background h-10 w-full min-w-0 rounded-md border px-3 text-sm";
const primaryBtn =
  "bg-primary text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-60";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold disabled:opacity-50";
const smallBtn =
  "hover:bg-muted inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-xs font-semibold whitespace-nowrap";

type Mode = { kind: "create" } | { kind: "edit"; item: LiveClass };

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error ? (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-red-700">
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** Schedule a class (admins), or edit one (admins: everything; tutors: topic and venue). */
function ClassDialog({
  mode,
  isAdmin,
  defaultDate,
  onClose,
}: {
  mode: Mode;
  isAdmin: boolean;
  defaultDate: string;
  onClose: () => void;
}) {
  const uid = useId();
  const editing = mode.kind === "edit" ? mode.item : null;
  const cohorts = useLiveClassCohortsQuery(isAdmin && !editing);
  const staff = useStaffQuery(isAdmin);
  const tutors = (staff.data ?? []).filter((m) => m.role === "TUTOR");
  const create = useCreateLiveClassMutation();
  const update = useUpdateLiveClassMutation();
  const pending = create.isPending || update.isPending;

  const [form, setForm] = useState<NewLiveClass>(() => ({
    cohortId: editing?.cohort.id ?? "",
    topic: editing?.topic ?? "",
    date: editing?.date ?? defaultDate,
    time: editing?.time ?? "10:00",
    durationMinutes: editing?.durationMinutes ?? 120,
    venue: editing?.venue ?? "",
    tutorId: editing?.tutor?.id ?? null,
    repeatWeekly: false,
  }));
  const [errors, setErrors] = useState<
    Partial<Record<keyof NewLiveClass, string>>
  >({});
  const [failure, setFailure] = useState<string | null>(null);
  const set = <K extends keyof NewLiveClass>(
    key: K,
    value: NewLiveClass[K],
  ) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };
  const ids = (key: string) => `${uid}-${key}`;
  const described = (key: keyof NewLiveClass, hint = false) =>
    errors[key] ? `${ids(key)}-error` : hint ? `${ids(key)}-hint` : undefined;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (isAdmin && !editing && !form.cohortId)
      next.cohortId = "Choose the cohort.";
    if (!form.topic.trim()) next.topic = "Enter what the class covers.";
    if (isAdmin && !isDate(form.date)) next.date = "Choose the date.";
    if (isAdmin && !/^([01]\d|2[0-3]):[0-5]\d$/.test(form.time))
      next.time = "Choose the start time.";
    const venue = form.venue.trim();
    if (/^(https?:|www\.)/i.test(venue) && !/^https?:\/\/\S+$/i.test(venue))
      next.venue = "A join link must start with https:// and have no spaces.";
    setErrors(next);
    setFailure(null);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(ids(first))?.focus();
      return;
    }
    try {
      if (!editing) {
        const result = await create.mutateAsync(form);
        toast.success(
          result.created === 1
            ? `Class scheduled for ${dayLabel(form.date)} at ${timeLabel(form.time)} WAT.`
            : `${result.created} weekly classes scheduled, starting ${dayLabel(form.date)}.`,
        );
      } else {
        const changes: LiveClassChanges = isAdmin
          ? {
              topic: form.topic.trim(),
              venue: venue || null,
              date: form.date,
              time: form.time,
              durationMinutes: form.durationMinutes,
              tutorId: form.tutorId,
            }
          : { topic: form.topic.trim(), venue: venue || null };
        await update.mutateAsync({ id: editing.id, changes });
        toast.success("Class updated. Students see the change straight away.");
      }
      onClose();
    } catch (err) {
      setFailure(apiError(err));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? "Edit class" : "Schedule a class"}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? isAdmin
                ? `${editing.cohort.title} · ${dayLabel(editing.date)} at ${timeLabel(editing.time)} WAT`
                : `${editing.cohort.title} · ${dayLabel(editing.date)} at ${timeLabel(editing.time)} WAT. Admins set the time; you can change the topic and where it happens.`
              : "Students in the cohort see it on their Home and Schedule pages. Times are WAT."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          {isAdmin && !editing ? (
            <Field id={ids("cohortId")} label="Cohort" error={errors.cohortId}>
              <select
                id={ids("cohortId")}
                value={form.cohortId}
                onChange={(e) => set("cohortId", e.target.value)}
                aria-invalid={Boolean(errors.cohortId)}
                aria-describedby={described("cohortId")}
                className={field}
              >
                <option value="">
                  {cohorts.isLoading ? "Loading cohorts…" : "Choose a cohort"}
                </option>
                {cohorts.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                    {c.course ? ` · ${c.course.title}` : ""}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          <Field id={ids("topic")} label="Topic" error={errors.topic}>
            <input
              id={ids("topic")}
              value={form.topic}
              maxLength={200}
              onChange={(e) => set("topic", e.target.value)}
              aria-invalid={Boolean(errors.topic)}
              aria-describedby={described("topic")}
              className={field}
              placeholder="e.g. React forms and validation"
            />
          </Field>
          {isAdmin ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field id={ids("date")} label="Date" error={errors.date}>
                <input
                  id={ids("date")}
                  type="date"
                  value={form.date}
                  onChange={(e) => set("date", e.target.value)}
                  aria-invalid={Boolean(errors.date)}
                  aria-describedby={described("date")}
                  className={field}
                />
              </Field>
              <Field id={ids("time")} label="Starts (WAT)" error={errors.time}>
                <input
                  id={ids("time")}
                  type="time"
                  step={300}
                  value={form.time}
                  onChange={(e) => set("time", e.target.value)}
                  aria-invalid={Boolean(errors.time)}
                  aria-describedby={described("time")}
                  className={field}
                />
              </Field>
              <Field id={ids("durationMinutes")} label="Length">
                <select
                  id={ids("durationMinutes")}
                  value={form.durationMinutes}
                  onChange={(e) =>
                    set("durationMinutes", Number(e.target.value))
                  }
                  className={field}
                >
                  {[...new Set([...LENGTHS, form.durationMinutes])]
                    .sort((a, b) => a - b)
                    .map((m) => (
                      <option key={m} value={m}>
                        {lengthLabel(m)}
                      </option>
                    ))}
                </select>
              </Field>
            </div>
          ) : null}
          <Field
            id={ids("venue")}
            label="Where"
            hint="A room, or a join link starting with https://"
            error={errors.venue}
          >
            <input
              id={ids("venue")}
              value={form.venue}
              maxLength={500}
              spellCheck={false}
              onChange={(e) => set("venue", e.target.value)}
              aria-invalid={Boolean(errors.venue)}
              aria-describedby={described("venue", true)}
              className={field}
              placeholder="Room 3, Yaba campus"
            />
          </Field>
          {isAdmin ? (
            <Field id={ids("tutorId")} label="Tutor (optional)">
              <select
                id={ids("tutorId")}
                value={form.tutorId ?? ""}
                onChange={(e) => set("tutorId", e.target.value || null)}
                className={field}
              >
                <option value="">
                  {staff.isLoading ? "Loading tutors…" : "No tutor yet"}
                </option>
                {tutors.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.firstName} {t.lastName}
                  </option>
                ))}
              </select>
            </Field>
          ) : null}
          {isAdmin && !editing ? (
            <label className="flex min-h-11 items-center gap-3 text-sm">
              <input
                type="checkbox"
                className="size-4 shrink-0"
                checked={form.repeatWeekly}
                onChange={(e) => set("repeatWeekly", e.target.checked)}
              />
              Repeat every week until the cohort ends
            </label>
          ) : null}
          {failure ? (
            <p role="alert" className="text-sm text-red-700">
              {failure}
            </p>
          ) : null}
          <DialogFooter className="gap-2">
            <button type="button" onClick={onClose} className={secondaryBtn}>
              Cancel
            </button>
            <button type="submit" disabled={pending} className={primaryBtn}>
              {pending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}
              {editing ? "Save changes" : "Save class"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function DeleteDialog({
  item,
  onClose,
}: {
  item: LiveClass;
  onClose: () => void;
}) {
  const uid = useId();
  const remove = useDeleteLiveClassMutation();
  const [following, setFollowing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const confirm = async () => {
    setFailure(null);
    try {
      const { deleted } = await remove.mutateAsync({ id: item.id, following });
      toast.success(
        deleted === 1 ? "Class deleted." : `${deleted} classes deleted.`,
      );
      onClose();
    } catch (err) {
      setFailure(apiError(err));
    }
  };
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Delete this class?</DialogTitle>
          <DialogDescription>
            {item.topic} · {item.cohort.title} · {dayLabel(item.date)} at{" "}
            {timeLabel(item.time)} WAT. Students stop seeing it straight away.
          </DialogDescription>
        </DialogHeader>
        {item.seriesId ? (
          <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
            <legend className="mb-1 text-sm font-medium">
              It repeats every week. Delete:
            </legend>
            {[
              [false, "Only this class"],
              [true, "This class and every later one in the series"],
            ].map(([value, label]) => (
              <label
                key={String(value)}
                className="flex min-h-11 items-center gap-3 text-sm"
              >
                <input
                  type="radio"
                  name={`${uid}-scope`}
                  className="size-4"
                  checked={following === value}
                  onChange={() => setFollowing(value as boolean)}
                />
                {label as string}
              </label>
            ))}
          </fieldset>
        ) : null}
        {failure ? (
          <p role="alert" className="text-sm text-red-700">
            {failure}
          </p>
        ) : null}
        <DialogFooter className="gap-2">
          <button type="button" onClick={onClose} className={secondaryBtn}>
            Keep it
          </button>
          <button
            type="button"
            disabled={remove.isPending}
            onClick={confirm}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-red-700 px-4 text-sm font-semibold text-white disabled:opacity-60"
          >
            {remove.isPending ? (
              <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : null}
            Delete
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ClassRow({
  item,
  isAdmin,
  onEdit,
  onDelete,
}: {
  item: LiveClass;
  isAdmin: boolean;
  onEdit: (item: LiveClass, button: HTMLButtonElement) => void;
  onDelete: (item: LiveClass, button: HTMLButtonElement) => void;
}) {
  return (
    <li className="flex flex-wrap items-start gap-x-6 gap-y-2 border-t px-4 py-3 first:border-t-0">
      <div className="w-32 shrink-0 tabular-nums">
        <div className="font-semibold">{timeLabel(item.time)}</div>
        <div className="text-muted-foreground text-xs">
          to {timeLabel(endTime(item.time, item.durationMinutes))} WAT
        </div>
      </div>
      <div className="flex min-w-0 flex-[2_1_220px] flex-col gap-0.5">
        <div className="font-semibold [overflow-wrap:anywhere]">
          {item.topic}
        </div>
        <div className="text-muted-foreground text-xs [overflow-wrap:anywhere]">
          {item.cohort.title}
          {item.tutor
            ? ` · with ${item.tutor.name}`
            : isAdmin
              ? " · no tutor yet"
              : ""}
          {item.seriesId ? " · weekly" : ""}
        </div>
      </div>
      <div className="min-w-0 flex-[1_1_160px] text-sm">
        <Venue item={item} />
      </div>
      {/* Tutors only get classes they may edit (theirs or on their courses) */}
      <div className="ml-auto flex gap-2">
        <button
          type="button"
          className={smallBtn}
          aria-label={`Edit ${item.topic} on ${dayLabel(item.date)}`}
          onClick={(e) => onEdit(item, e.currentTarget)}
        >
          <Pencil className="size-3.5" aria-hidden /> Edit
        </button>
        {isAdmin ? (
          <button
            type="button"
            className={`${smallBtn} border-red-300 text-red-700`}
            aria-label={`Delete ${item.topic} on ${dayLabel(item.date)}`}
            onClick={(e) => onDelete(item, e.currentTarget)}
          >
            <Trash2 className="size-3.5" aria-hidden /> Delete
          </button>
        ) : null}
      </div>
    </li>
  );
}

function LiveClassesView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const { canManageEnrolments: isAdmin } = useStaffRole();
  const today = lagosToday();
  const requested = params.get("week");
  const from = mondayOf(isDate(requested) ? requested : today);
  const to = addDays(from, 6);
  const week = useLiveClassesQuery({ from, to });
  const [mode, setMode] = useState<Mode | null>(null);
  const [deleting, setDeleting] = useState<LiveClass | null>(null);
  const returnTo = useRef<HTMLElement | null>(null);
  const restoreFocus = () =>
    requestAnimationFrame(() => {
      const el = returnTo.current;
      (el && document.contains(el)
        ? el
        : document.querySelector<HTMLElement>("h1")
      )?.focus();
    });

  const goWeek = (monday: string | null) =>
    router.replace(
      monday && monday !== mondayOf(today)
        ? `${pathname}?week=${monday}`
        : pathname,
    );

  const classes = week.data?.classes ?? [];
  const days = Array.from({ length: 7 }, (_, i) => addDays(from, i)).map(
    (date) => ({
      date,
      items: classes.filter((c) => c.date === date),
    }),
  );
  const busyDays = days.filter((d) => d.items.length);
  const thisWeek = from === mondayOf(today);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 tabIndex={-1} className="text-2xl font-bold outline-none">
            Live classes
          </h1>
          <p className="text-muted-foreground text-sm">
            {isAdmin
              ? "Class times for every cohort, in WAT. Students see them on their Home and Schedule pages."
              : "Your classes, in WAT. Admins set the times; you can change the topic and the venue or link."}
          </p>
        </div>
        {isAdmin ? (
          <button
            type="button"
            className={primaryBtn}
            onClick={(e) => {
              returnTo.current = e.currentTarget;
              setMode({ kind: "create" });
            }}
          >
            <CalendarPlus className="size-4" aria-hidden /> Schedule a class
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          className={secondaryBtn}
          onClick={() => goWeek(addDays(from, -7))}
          aria-label="Previous week"
        >
          <ChevronLeft className="size-4" aria-hidden />
        </button>
        <h2 className="min-w-0 text-base font-semibold" aria-live="polite">
          {rangeLabel(from, to)}
        </h2>
        <button
          type="button"
          className={secondaryBtn}
          onClick={() => goWeek(addDays(from, 7))}
          aria-label="Next week"
        >
          <ChevronRight className="size-4" aria-hidden />
        </button>
        {!thisWeek ? (
          <button
            type="button"
            className={secondaryBtn}
            onClick={() => goWeek(null)}
          >
            This week
          </button>
        ) : null}
      </div>

      {week.isError ? (
        <ErrorEmptyState onRetry={week.refetch} />
      ) : week.isLoading ? (
        <div
          role="status"
          aria-label="Loading classes"
          className="bg-muted h-48 animate-pulse rounded-lg"
        />
      ) : busyDays.length === 0 ? (
        <section className="bg-background flex max-w-[640px] flex-col gap-2 rounded-lg border p-6">
          <h3 className="text-base font-semibold">No classes this week</h3>
          <p className="text-muted-foreground text-sm">
            {isAdmin
              ? "Use Schedule a class to add one, or repeat a class every week until the cohort ends."
              : "When an admin schedules a class for your cohorts, it shows here."}
          </p>
        </section>
      ) : (
        <div className="flex flex-col gap-4" aria-busy={week.isFetching}>
          {busyDays.map(({ date, items }) => (
            <section
              key={date}
              aria-labelledby={`day-${date}`}
              className="bg-background rounded-lg border"
            >
              <div className="flex items-center gap-2 border-b px-4 py-3">
                <h3 id={`day-${date}`} className="text-sm font-semibold">
                  {dayLabel(date)}
                </h3>
                {date === today ? (
                  <StatusPill tone="info">Today</StatusPill>
                ) : null}
                {date < today ? (
                  <span className="text-muted-foreground text-xs">Past</span>
                ) : null}
              </div>
              <ul className="m-0 list-none p-0">
                {items.map((item) => (
                  <ClassRow
                    key={item.id}
                    item={item}
                    isAdmin={isAdmin}
                    onEdit={(it, button) => {
                      returnTo.current = button;
                      setMode({ kind: "edit", item: it });
                    }}
                    onDelete={(it, button) => {
                      returnTo.current = button;
                      setDeleting(it);
                    }}
                  />
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {mode ? (
        <ClassDialog
          key={mode.kind === "edit" ? mode.item.id : "new"}
          mode={mode}
          isAdmin={isAdmin}
          defaultDate={thisWeek ? today : from}
          onClose={() => {
            setMode(null);
            restoreFocus();
          }}
        />
      ) : null}
      {deleting ? (
        <DeleteDialog
          item={deleting}
          onClose={() => {
            setDeleting(null);
            // The row may be gone; restoreFocus falls back to the heading
            restoreFocus();
          }}
        />
      ) : null}
    </div>
  );
}

export default function LiveClassesPage() {
  return (
    <RoleGate allow="content">
      <Suspense>
        <LiveClassesView />
      </Suspense>
    </RoleGate>
  );
}
