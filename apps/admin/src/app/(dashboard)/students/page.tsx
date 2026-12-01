"use client";

import { Loader2, Search, UserPlus } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useId, useState } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components";
import { ErrorEmptyState } from "@workspace/ui/lib";
import { useCourseOptionsQuery } from "@/services/learning/learning.queries";
import {
  useCreateStudentMutation,
  useDashboardStudentsQuery,
  useStudentCohortsQuery,
} from "@/services/students/students.queries";
import type {
  NewStudent,
  PaymentMethod,
  PaymentState,
  StudentSort,
  StudentStatus,
} from "@/services/students/students.types";
import { lastSeen, PAYMENT, STATUS, STATUS_ORDER } from "@/lib/student-status";
import { ResendLinkButton } from "./_components/resend-link-button";
import { RoleGate } from "../learning/_components/role-gate";
import { StatusPill } from "../learning/_components/status-pill";
import { apiError, formatDate } from "../learning/_components/utils";

const field =
  "border-input bg-background h-10 w-full min-w-0 rounded-md border px-3 text-sm";
const primaryBtn =
  "bg-primary text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-60";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold disabled:opacity-50";

const naira = new Intl.NumberFormat("en-NG", {
  style: "currency",
  currency: "NGN",
  maximumFractionDigits: 0,
});

const today = () => new Date().toISOString().slice(0, 10);

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  populalyKnownAs: "",
  whatsAppNumber: "",
  courseId: "",
  cohortId: "",
  nextOfKinName: "",
  nextOfKinContact: "",
  nextOfKinLocation: "",
  deposit: "",
  paymentDate: "",
  paymentMethod: "transfer" as PaymentMethod,
};

type FormState = typeof EMPTY_FORM;
type FormErrors = Partial<Record<keyof FormState, string>>;

function validate(form: FormState): FormErrors {
  const errors: FormErrors = {};
  const required: [keyof FormState, string][] = [
    ["firstName", "Enter the first name."],
    ["lastName", "Enter the last name."],
    ["whatsAppNumber", "Enter a WhatsApp number."],
    ["courseId", "Choose the course."],
    ["cohortId", "Choose the cohort."],
    ["nextOfKinName", "Enter the next of kin's name."],
    ["nextOfKinContact", "Enter the next of kin's phone number."],
    ["nextOfKinLocation", "Enter where the next of kin lives."],
    ["paymentDate", "Enter the date the payment was made."],
  ];
  for (const [key, message] of required) {
    if (!String(form[key]).trim()) errors[key] = message;
  }
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
    errors.email = "Enter the student's email address.";
  const amount = Number(form.deposit);
  if (!form.deposit.trim() || !Number.isFinite(amount) || amount < 0)
    errors.deposit = "Enter the amount paid, in naira.";
  return errors;
}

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
        <p id={`${id}-error`} className="text-xs text-red-600">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function AddStudentDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const uid = useId();
  const ids = (name: string) => `${uid}-${name}`;
  const [form, setForm] = useState<FormState>({
    ...EMPTY_FORM,
    paymentDate: today(),
  });
  const [photo, setPhoto] = useState<File | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const courses = useCourseOptionsQuery();
  const cohorts = useStudentCohortsQuery(form.courseId);
  const create = useCreateStudentMutation();
  const cohort = cohorts.data?.find((c) => c.id === form.cohortId);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  const describedBy = (name: keyof FormState) =>
    errors[name] ? `${ids(name)}-error` : undefined;

  const reset = () => {
    setForm({ ...EMPTY_FORM, paymentDate: today() });
    setPhoto(null);
    setErrors({});
    setServerError(null);
  };

  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setServerError(null);
    const found = validate(form);
    if (cohort && Number(form.deposit) > cohort.fee)
      found.deposit = `More than the cohort fee (${naira.format(cohort.fee)}).`;
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      document.getElementById(ids(first))?.focus();
      return;
    }
    const payload: NewStudent = {
      firstName: form.firstName.trim(),
      lastName: form.lastName.trim(),
      email: form.email.trim().toLowerCase(),
      populalyKnownAs: form.populalyKnownAs.trim() || form.firstName.trim(),
      whatsAppNumber: form.whatsAppNumber.trim(),
      cohortId: form.cohortId,
      nextOfKinName: form.nextOfKinName.trim(),
      nextOfKinContact: form.nextOfKinContact.trim(),
      nextOfKinLocation: form.nextOfKinLocation.trim(),
      deposit: Number(form.deposit),
      paymentDate: form.paymentDate,
      paymentMethod: form.paymentMethod,
      photo,
    };
    try {
      await create.mutateAsync(payload);
      toast.success(
        `${payload.firstName} ${payload.lastName} is registered. A "set your password" email is on its way to ${payload.email}.`,
      );
      reset();
      onOpenChange(false);
    } catch (err) {
      setServerError(apiError(err));
    }
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && create.isPending) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <form onSubmit={submit} className="flex flex-col gap-5" noValidate>
          <DialogHeader>
            <DialogTitle>Add a student</DialogTitle>
            <DialogDescription>
              For students whose payment is confirmed. They get access to their
              cohort&apos;s course straight away and an email to set their
              password for learning.techstudioacademy.com.
            </DialogDescription>
          </DialogHeader>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold">Student</legend>
            <Field
              id={ids("firstName")}
              label="First name"
              error={errors.firstName}
            >
              <input
                id={ids("firstName")}
                name="given-name"
                autoComplete="off"
                value={form.firstName}
                onChange={(e) => set("firstName", e.target.value)}
                aria-invalid={Boolean(errors.firstName)}
                aria-describedby={describedBy("firstName")}
                className={field}
              />
            </Field>
            <Field
              id={ids("lastName")}
              label="Last name"
              error={errors.lastName}
            >
              <input
                id={ids("lastName")}
                name="family-name"
                autoComplete="off"
                value={form.lastName}
                onChange={(e) => set("lastName", e.target.value)}
                aria-invalid={Boolean(errors.lastName)}
                aria-describedby={describedBy("lastName")}
                className={field}
              />
            </Field>
            <Field
              id={ids("email")}
              label="Email"
              hint="They log in with this and receive the set-password email here."
              error={errors.email}
            >
              <input
                id={ids("email")}
                type="email"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                value={form.email}
                onChange={(e) => set("email", e.target.value)}
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  describedBy("email") ?? `${ids("email")}-hint`
                }
                className={field}
              />
            </Field>
            <Field
              id={ids("whatsAppNumber")}
              label="WhatsApp number"
              error={errors.whatsAppNumber}
            >
              <input
                id={ids("whatsAppNumber")}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={form.whatsAppNumber}
                onChange={(e) => set("whatsAppNumber", e.target.value)}
                aria-invalid={Boolean(errors.whatsAppNumber)}
                aria-describedby={describedBy("whatsAppNumber")}
                className={field}
              />
            </Field>
            <Field
              id={ids("populalyKnownAs")}
              label="Known as (optional)"
              hint="Leave empty to use the first name."
            >
              <input
                id={ids("populalyKnownAs")}
                autoComplete="off"
                value={form.populalyKnownAs}
                onChange={(e) => set("populalyKnownAs", e.target.value)}
                className={field}
              />
            </Field>
            <Field
              id={ids("photo")}
              label="Photo (optional)"
              hint="JPG, PNG or GIF."
            >
              <input
                id={ids("photo")}
                type="file"
                accept=".jpg,.jpeg,.png,.gif"
                onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
                className="text-sm file:mr-3 file:rounded-md file:border file:bg-transparent file:px-3 file:py-1.5 file:text-sm"
              />
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-2">
            <legend className="mb-2 text-sm font-semibold">Class</legend>
            <Field id={ids("courseId")} label="Course" error={errors.courseId}>
              <select
                id={ids("courseId")}
                value={form.courseId}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    courseId: e.target.value,
                    cohortId: "",
                  }))
                }
                aria-invalid={Boolean(errors.courseId)}
                aria-describedby={describedBy("courseId")}
                className={field}
              >
                <option value="">
                  {courses.isLoading ? "Loading courses…" : "Choose a course"}
                </option>
                {courses.data?.map((course) => (
                  <option key={course.id} value={course.id}>
                    {course.title}
                  </option>
                ))}
              </select>
            </Field>
            <Field
              id={ids("cohortId")}
              label="Cohort"
              hint={
                cohort
                  ? `Fee ${naira.format(cohort.fee)}`
                  : form.courseId && cohorts.data?.length === 0
                    ? "This course has no cohorts yet. Create one under Classes."
                    : undefined
              }
              error={errors.cohortId}
            >
              <select
                id={ids("cohortId")}
                value={form.cohortId}
                disabled={!form.courseId}
                onChange={(e) => set("cohortId", e.target.value)}
                aria-invalid={Boolean(errors.cohortId)}
                aria-describedby={describedBy("cohortId")}
                className={`${field} disabled:opacity-60`}
              >
                <option value="">
                  {!form.courseId
                    ? "Choose a course first"
                    : cohorts.isLoading
                      ? "Loading cohorts…"
                      : "Choose a cohort"}
                </option>
                {cohorts.data?.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title} · {c.type} · starts {formatDate(c.startDate)}
                  </option>
                ))}
              </select>
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-3">
            <legend className="mb-2 text-sm font-semibold">
              Confirmed payment
            </legend>
            <Field
              id={ids("deposit")}
              label="Amount paid (₦)"
              error={errors.deposit}
            >
              <input
                id={ids("deposit")}
                type="number"
                inputMode="numeric"
                min={0}
                step={1}
                value={form.deposit}
                onChange={(e) => set("deposit", e.target.value)}
                aria-invalid={Boolean(errors.deposit)}
                aria-describedby={describedBy("deposit")}
                className={`${field} tabular-nums`}
              />
            </Field>
            <Field
              id={ids("paymentDate")}
              label="Payment date"
              error={errors.paymentDate}
            >
              <input
                id={ids("paymentDate")}
                type="date"
                max={today()}
                value={form.paymentDate}
                onChange={(e) => set("paymentDate", e.target.value)}
                aria-invalid={Boolean(errors.paymentDate)}
                aria-describedby={describedBy("paymentDate")}
                className={field}
              />
            </Field>
            <Field id={ids("paymentMethod")} label="Method">
              <select
                id={ids("paymentMethod")}
                value={form.paymentMethod}
                onChange={(e) =>
                  set("paymentMethod", e.target.value as PaymentMethod)
                }
                className={field}
              >
                <option value="transfer">Bank transfer</option>
                <option value="cash">Cash</option>
                <option value="pos">POS</option>
              </select>
            </Field>
          </fieldset>

          <fieldset className="grid gap-4 sm:grid-cols-3">
            <legend className="mb-2 text-sm font-semibold">Next of kin</legend>
            <Field
              id={ids("nextOfKinName")}
              label="Name"
              error={errors.nextOfKinName}
            >
              <input
                id={ids("nextOfKinName")}
                autoComplete="off"
                value={form.nextOfKinName}
                onChange={(e) => set("nextOfKinName", e.target.value)}
                aria-invalid={Boolean(errors.nextOfKinName)}
                aria-describedby={describedBy("nextOfKinName")}
                className={field}
              />
            </Field>
            <Field
              id={ids("nextOfKinContact")}
              label="Phone number"
              error={errors.nextOfKinContact}
            >
              <input
                id={ids("nextOfKinContact")}
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={form.nextOfKinContact}
                onChange={(e) => set("nextOfKinContact", e.target.value)}
                aria-invalid={Boolean(errors.nextOfKinContact)}
                aria-describedby={describedBy("nextOfKinContact")}
                className={field}
              />
            </Field>
            <Field
              id={ids("nextOfKinLocation")}
              label="Location"
              error={errors.nextOfKinLocation}
            >
              <input
                id={ids("nextOfKinLocation")}
                autoComplete="off"
                value={form.nextOfKinLocation}
                onChange={(e) => set("nextOfKinLocation", e.target.value)}
                aria-invalid={Boolean(errors.nextOfKinLocation)}
                aria-describedby={describedBy("nextOfKinLocation")}
                className={field}
              />
            </Field>
          </fieldset>

          {serverError ? (
            <p role="alert" className="text-sm text-red-600">
              {serverError}
            </p>
          ) : null}

          <DialogFooter>
            <button
              type="button"
              onClick={() => onOpenChange(false)}
              disabled={create.isPending}
              className={secondaryBtn}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={create.isPending}
              className={primaryBtn}
            >
              {create.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}
              {create.isPending ? "Registering…" : "Register student"}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StudentsView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const courseId = params.get("course") ?? "";
  const cohortId = params.get("cohort") ?? "";
  const q = params.get("q") ?? "";
  const status = (params.get("status") ?? "") as StudentStatus | "";
  const payment = (params.get("payment") ?? "") as PaymentState | "";
  const sort = (params.get("sort") ?? "newest") as StudentSort;
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [search, setSearch] = useState(q);
  // Today's "Add student" button links here with ?add=1
  const [addOpen, setAddOpen] = useState(params.get("add") === "1");
  const courses = useCourseOptionsQuery();
  const cohorts = useStudentCohortsQuery(courseId);
  const students = useDashboardStudentsQuery({
    q,
    courseId,
    cohortId,
    status,
    payment,
    sort,
    page,
  });

  const setParams = (next: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(next)) {
      if (v) sp.set(k, v);
      else sp.delete(k);
    }
    const qs = sp.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname);
  };

  // Search after the user stops typing, and keep it in the URL
  useEffect(() => {
    const term = search.trim();
    if (term === q) return;
    const timer = setTimeout(
      () => setParams({ q: term || null, page: null }),
      350,
    );
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const rows = students.data?.items ?? [];
  const meta = students.data?.metadata;
  const total = meta?.total ?? 0;
  const pages = Math.max(1, meta?.totalPages ?? 1);
  const filtered = Boolean(q || courseId || cohortId || status || payment);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-bold">Students</h1>
          <p className="text-muted-foreground text-sm">
            Everyone on record: course access, payment and how far they&apos;ve
            got. Open a student to see everything about them.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className={primaryBtn}
        >
          <UserPlus className="size-4" aria-hidden /> Add student
        </button>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-64">
          <label htmlFor="students-course" className="text-sm font-medium">
            Course
          </label>
          <select
            id="students-course"
            value={courseId}
            onChange={(e) =>
              setParams({
                course: e.target.value || null,
                cohort: null,
                page: null,
              })
            }
            className={field}
          >
            <option value="">
              {courses.isLoading ? "Loading courses…" : "All courses"}
            </option>
            {courses.data?.map((course) => (
              <option key={course.id} value={course.id}>
                {course.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-72">
          <label htmlFor="students-cohort" className="text-sm font-medium">
            Cohort
          </label>
          <select
            id="students-cohort"
            value={cohortId}
            disabled={!courseId}
            onChange={(e) =>
              setParams({ cohort: e.target.value || null, page: null })
            }
            className={`${field} disabled:opacity-60`}
          >
            <option value="">
              {!courseId
                ? "Choose a course first"
                : cohorts.isLoading
                  ? "Loading cohorts…"
                  : "All cohorts"}
            </option>
            {cohorts.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-48">
          <label htmlFor="students-status" className="text-sm font-medium">
            Status
          </label>
          <select
            id="students-status"
            value={status}
            onChange={(e) =>
              setParams({ status: e.target.value || null, page: null })
            }
            className={field}
          >
            <option value="">Any status</option>
            {STATUS_ORDER.map((value) => (
              <option key={value} value={value}>
                {STATUS[value].label}
              </option>
            ))}
          </select>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-40">
          <label htmlFor="students-payment" className="text-sm font-medium">
            Payment
          </label>
          <select
            id="students-payment"
            value={payment}
            onChange={(e) =>
              setParams({ payment: e.target.value || null, page: null })
            }
            className={field}
          >
            <option value="">Any</option>
            <option value="owed">Balance owed</option>
            <option value="paid">Paid in full</option>
            <option value="no_fee">No fee</option>
          </select>
        </div>
        <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-44">
          <label htmlFor="students-sort" className="text-sm font-medium">
            Sort
          </label>
          <select
            id="students-sort"
            value={sort}
            onChange={(e) =>
              setParams({
                sort: e.target.value === "newest" ? null : e.target.value,
                page: null,
              })
            }
            className={field}
          >
            <option value="newest">Newest first</option>
            <option value="last_active">Quiet the longest</option>
            <option value="name">Name</option>
          </select>
        </div>
        <div className="relative w-full min-w-0 sm:w-72">
          <label htmlFor="students-search" className="sr-only">
            Search students by name, email or WhatsApp number
          </label>
          <Search
            className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
            aria-hidden
          />
          <input
            id="students-search"
            type="search"
            spellCheck={false}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email or WhatsApp"
            className={`${field} pl-9`}
          />
        </div>
      </div>

      {students.isError ? (
        <ErrorEmptyState onRetry={students.refetch} />
      ) : (
        <div className="bg-background flex min-w-0 flex-col rounded-lg border">
          <div
            className="text-muted-foreground border-b p-3 text-sm"
            role="status"
            aria-live="polite"
          >
            {students.isLoading
              ? "Loading students…"
              : `${total} ${total === 1 ? "student" : "students"}${filtered ? " match" : ""}`}
          </div>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-muted-foreground">
                    Student
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Course and cohort
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Payment
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Progress
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    Status
                  </TableHead>
                  <TableHead className="text-muted-foreground">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody aria-busy={students.isFetching}>
                {students.isLoading
                  ? Array.from({ length: 6 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={6}>
                          <div className="bg-muted h-5 animate-pulse rounded" />
                        </TableCell>
                      </TableRow>
                    ))
                  : rows.map((student) => {
                      const name =
                        `${student.user.firstName} ${student.user.lastName}`.trim();
                      const st = STATUS[student.status];
                      return (
                        <TableRow key={student.id}>
                          <TableCell className="max-w-[240px]">
                            <Link
                              href={`/students/${student.id}`}
                              className="text-primary block truncate font-semibold hover:underline"
                            >
                              {name}
                            </Link>
                            <div
                              className="text-muted-foreground truncate text-xs"
                              title={student.user.email}
                            >
                              {student.user.email}
                            </div>
                          </TableCell>
                          <TableCell className="max-w-[240px] text-sm">
                            <span className="line-clamp-2">
                              {student.access?.course.title ??
                                "No course access"}
                            </span>
                            <span className="text-muted-foreground line-clamp-1 text-xs">
                              {student.cohort?.title ?? "No cohort"}
                            </span>
                          </TableCell>
                          <TableCell className="text-sm whitespace-nowrap tabular-nums">
                            {student.payment.state === "owed" ? (
                              <>
                                <StatusPill tone="danger">
                                  {naira.format(student.payment.balance)} owed
                                </StatusPill>
                                <div className="text-muted-foreground mt-1 text-xs">
                                  {naira.format(student.payment.paid)} paid
                                </div>
                              </>
                            ) : (
                              <StatusPill
                                tone={PAYMENT[student.payment.state].tone}
                              >
                                {PAYMENT[student.payment.state].label}
                              </StatusPill>
                            )}
                          </TableCell>
                          <TableCell className="min-w-[140px] text-sm">
                            {student.progress ? (
                              <div className="flex flex-col gap-1">
                                <div
                                  role="progressbar"
                                  aria-label={`Progress for ${name}`}
                                  aria-valuenow={student.progress.percent}
                                  aria-valuemin={0}
                                  aria-valuemax={100}
                                  className="bg-primary/10 h-1.5 w-28 rounded-full"
                                >
                                  <div
                                    className="bg-primary h-1.5 rounded-full"
                                    style={{
                                      width: `${student.progress.percent}%`,
                                    }}
                                  />
                                </div>
                                <span className="text-muted-foreground text-xs tabular-nums">
                                  {student.progress.completedLectures} of{" "}
                                  {student.progress.totalLectures} lectures
                                </span>
                              </div>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm">
                            <span title={st.hint}>
                              <StatusPill tone={st.tone}>{st.label}</StatusPill>
                            </span>
                            <div className="text-muted-foreground mt-1 text-xs whitespace-nowrap">
                              {student.status === "access_ending" ||
                              student.status === "access_ended"
                                ? `Ends ${formatDate(student.access?.expiresAt)}`
                                : `Last active: ${lastSeen(student.lastActivityAt).toLowerCase()}`}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <ResendLinkButton student={student} />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                {!students.isLoading && rows.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-muted-foreground py-10 text-center text-sm"
                    >
                      {filtered ? (
                        <>
                          No students match these filters.{" "}
                          <button
                            type="button"
                            className="text-primary font-medium underline"
                            onClick={() => {
                              setSearch("");
                              setParams({
                                q: null,
                                course: null,
                                cohort: null,
                                status: null,
                                payment: null,
                                page: null,
                              });
                            }}
                          >
                            Clear filters
                          </button>
                        </>
                      ) : (
                        "No students yet. Use Add student to register one."
                      )}
                    </TableCell>
                  </TableRow>
                ) : null}
              </TableBody>
            </Table>
          </div>
          {pages > 1 ? (
            <nav
              aria-label="Pages"
              className="flex items-center justify-between gap-3 border-t p-3 text-sm"
            >
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setParams({ page: String(page - 1) })}
                className={secondaryBtn}
              >
                Previous
              </button>
              <span className="tabular-nums">
                Page {page} of {pages}
              </span>
              <button
                type="button"
                disabled={page >= pages}
                onClick={() => setParams({ page: String(page + 1) })}
                className={secondaryBtn}
              >
                Next
              </button>
            </nav>
          ) : null}
        </div>
      )}

      <AddStudentDialog
        open={addOpen}
        onOpenChange={(open) => {
          setAddOpen(open);
          if (!open && params.get("add")) setParams({ add: null });
        }}
      />
    </div>
  );
}

export default function StudentsPage() {
  return (
    <RoleGate allow="enrolments">
      <Suspense>
        <StudentsView />
      </Suspense>
    </RoleGate>
  );
}
