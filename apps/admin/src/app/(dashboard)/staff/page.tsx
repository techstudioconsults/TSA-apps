"use client";

import { Loader2, UserPlus } from "lucide-react";
import { useId, useRef, useState } from "react";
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
import { lastSeen } from "@/lib/student-status";
import { useCoursesSummaryQuery } from "@/services/learning/learning.queries";
import {
  useAddStaffMutation,
  useAssignCoursesMutation,
  useStaffQuery,
} from "@/services/staff/staff.queries";
import type {
  NewStaff,
  StaffMember,
  StaffRole,
} from "@/services/staff/staff.types";
import { RoleGate } from "../learning/_components/role-gate";
import { StatusPill, type PillTone } from "../learning/_components/status-pill";
import { apiError } from "../learning/_components/utils";
import { ResendLinkButton } from "../students/_components/resend-link-button";

const field =
  "border-input bg-background h-10 w-full min-w-0 rounded-md border px-3 text-sm";
const primaryBtn =
  "bg-primary text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold disabled:opacity-60";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold disabled:opacity-50";

const ROLE: Record<StaffRole, { label: string; tone: PillTone }> = {
  "SUPER ADMIN": { label: "Super admin", tone: "info" },
  ADMINISTRATION: { label: "Admin", tone: "info" },
  TUTOR: { label: "Tutor", tone: "neutral" },
  PRODUCT: { label: "Product", tone: "neutral" },
  MARKETING: { label: "Marketing", tone: "neutral" },
  PARKING_ADMIN: { label: "Parking admin", tone: "neutral" },
};
const isAdminRole = (role: StaffRole) =>
  role === "SUPER ADMIN" || role === "ADMINISTRATION";

/** Checkboxes for every course; the parent owns which are ticked. */
function CourseChecklist({
  selected,
  onChange,
  legend,
}: {
  selected: string[];
  onChange: (ids: string[]) => void;
  legend: string;
}) {
  const courses = useCoursesSummaryQuery();
  if (courses.isLoading)
    return (
      <div
        role="status"
        aria-label="Loading courses"
        className="bg-muted h-40 animate-pulse rounded-md"
      />
    );
  if (courses.isError)
    return (
      <p role="alert" className="text-sm text-red-700">
        Couldn&apos;t load the courses. Close this and try again.
      </p>
    );
  const list = courses.data ?? [];
  return (
    <fieldset className="m-0 flex min-w-0 flex-col border-0 p-0">
      <legend className="mb-1 text-sm font-medium">{legend}</legend>
      <div className="flex max-h-72 flex-col overflow-y-auto rounded-md border px-3 py-1">
        {list.length === 0 ? (
          <p className="text-muted-foreground py-2 text-sm">
            There are no courses yet.
          </p>
        ) : (
          list.map((course) => (
            <label
              key={course.id}
              className="flex min-h-11 items-center gap-3 text-sm"
            >
              <input
                type="checkbox"
                className="size-4 shrink-0"
                checked={selected.includes(course.id)}
                onChange={(e) =>
                  onChange(
                    e.target.checked
                      ? [...selected, course.id]
                      : selected.filter((id) => id !== course.id),
                  )
                }
              />
              <span className="min-w-0 [overflow-wrap:anywhere]">
                {course.title}
              </span>
            </label>
          ))
        )}
      </div>
    </fieldset>
  );
}

function AssignDialog({
  member,
  onClose,
  returnFocus,
}: {
  member: StaffMember;
  onClose: () => void;
  returnFocus: () => void;
}) {
  const assign = useAssignCoursesMutation();
  const [selected, setSelected] = useState(() =>
    member.courses.map((c) => c.id),
  );
  const [error, setError] = useState<string | null>(null);
  const name = `${member.firstName} ${member.lastName}`.trim();

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const updated = await assign.mutateAsync({
        id: member.id,
        courseIds: selected,
      });
      const count = updated.courses.length;
      toast.success(
        count
          ? `${member.firstName} now teaches ${count} ${count === 1 ? "course" : "courses"}.`
          : `${member.firstName} has no courses now.`,
      );
      onClose();
    } catch (err) {
      setError(apiError(err));
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent
        className="max-w-md"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          returnFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Courses {name} teaches</DialogTitle>
          <DialogDescription>
            A tutor sees the lectures and students of these courses only. They
            never see payments.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={save} className="flex flex-col gap-4">
          <CourseChecklist
            selected={selected}
            onChange={setSelected}
            legend="Courses"
          />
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
              disabled={assign.isPending}
              className={primaryBtn}
            >
              {assign.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}
              Save courses
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const blank: NewStaff = {
  firstName: "",
  lastName: "",
  email: "",
  role: "TUTOR",
  courseIds: [],
};

function AddStaffDialog({
  open,
  onOpenChange,
  returnFocus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  returnFocus: () => void;
}) {
  const uid = useId();
  const add = useAddStaffMutation();
  const [form, setForm] = useState<NewStaff>(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof NewStaff, string>>>(
    {},
  );
  const [failure, setFailure] = useState<string | null>(null);
  const set = <K extends keyof NewStaff>(key: K, value: NewStaff[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    // A message about a field goes once the field is being fixed
    setErrors((e) => (e[key] ? { ...e, [key]: undefined } : e));
  };

  const close = (next: boolean) => {
    if (!next) {
      setForm(blank);
      setErrors({});
      setFailure(null);
    }
    onOpenChange(next);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const next: typeof errors = {};
    if (!form.firstName.trim()) next.firstName = "Enter their first name.";
    if (!form.lastName.trim()) next.lastName = "Enter their last name.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      next.email = "Enter an email address like name@example.com.";
    setErrors(next);
    setFailure(null);
    const first = Object.keys(next)[0];
    if (first) {
      document.getElementById(`${uid}-${first}`)?.focus();
      return;
    }
    try {
      const result = await add.mutateAsync(form);
      if (result.inviteSent)
        toast.success(
          `${result.staff.firstName} added. We've emailed ${result.staff.email} a link to set a password.`,
        );
      else
        toast.warning(
          `${result.staff.firstName} added, but the email didn't send. Use "Resend set-password link" on their row.`,
        );
      close(false);
    } catch (err) {
      setFailure(apiError(err));
    }
  };

  const text = (
    key: "firstName" | "lastName" | "email",
    label: string,
    extra: React.InputHTMLAttributes<HTMLInputElement> = {},
  ) => (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label htmlFor={`${uid}-${key}`} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={`${uid}-${key}`}
        value={form[key]}
        onChange={(e) => set(key, e.target.value)}
        aria-invalid={Boolean(errors[key])}
        aria-describedby={errors[key] ? `${uid}-${key}-error` : undefined}
        className={field}
        {...extra}
      />
      {errors[key] ? (
        <p id={`${uid}-${key}-error`} className="text-sm text-red-700">
          {errors[key]}
        </p>
      ) : null}
    </div>
  );

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        className="max-h-[90vh] max-w-lg overflow-y-auto"
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          returnFocus();
        }}
      >
        <DialogHeader>
          <DialogTitle>Add staff</DialogTitle>
          <DialogDescription>
            We&apos;ll email them a link to set their own password for this
            dashboard.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="flex flex-col gap-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {text("firstName", "First name", { autoComplete: "off" })}
            {text("lastName", "Last name", { autoComplete: "off" })}
          </div>
          {text("email", "Email", {
            type: "email",
            autoComplete: "off",
            spellCheck: false,
          })}
          <fieldset className="m-0 flex flex-col gap-1 border-0 p-0">
            <legend className="mb-1 text-sm font-medium">Role</legend>
            {(
              [
                [
                  "TUTOR",
                  "Tutor",
                  "Sees only the courses you tick below. Never sees payments.",
                ],
                [
                  "ADMINISTRATION",
                  "Admin",
                  "Sees every course, student and payment.",
                ],
              ] as const
            ).map(([value, label, hint]) => (
              <label
                key={value}
                className="flex min-h-11 items-start gap-3 py-1 text-sm"
              >
                <input
                  type="radio"
                  name={`${uid}-role`}
                  value={value}
                  checked={form.role === value}
                  onChange={() => set("role", value)}
                  className="mt-0.5 size-4 shrink-0"
                />
                <span>
                  <span className="font-medium">{label}</span>
                  <span className="text-muted-foreground block">{hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          {form.role === "TUTOR" ? (
            <CourseChecklist
              selected={form.courseIds}
              onChange={(ids) => set("courseIds", ids)}
              legend="Courses they teach (you can change this later)"
            />
          ) : null}
          {failure ? (
            <p role="alert" className="text-sm text-red-700">
              {failure}
            </p>
          ) : null}
          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => close(false)}
              className={secondaryBtn}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={add.isPending}
              className={primaryBtn}
            >
              {add.isPending ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : null}
              Add and send invite
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function StaffRow({
  member,
  onAssign,
}: {
  member: StaffMember;
  onAssign: (member: StaffMember) => void;
}) {
  const name = `${member.firstName} ${member.lastName}`.trim();
  const role = ROLE[member.role] ?? { label: member.role, tone: "neutral" };
  return (
    <tr className="border-t align-top">
      <td className="px-4 py-3">
        <div className="font-semibold [overflow-wrap:anywhere]">{name}</div>
        <div className="text-muted-foreground text-xs [overflow-wrap:anywhere]">
          {member.email}
        </div>
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-col items-start gap-1">
          <StatusPill tone={role.tone}>{role.label}</StatusPill>
          <span className="text-muted-foreground text-xs">
            {member.passwordSet
              ? member.lastLoginAt
                ? `Last signed in ${lastSeen(member.lastLoginAt).toLowerCase()}`
                : "Hasn't signed in yet"
              : "Hasn't set a password"}
          </span>
        </div>
      </td>
      <td className="px-4 py-3">
        {isAdminRole(member.role) ? (
          <span className="text-muted-foreground text-sm">All courses</span>
        ) : member.role !== "TUTOR" ? (
          <span className="text-muted-foreground text-sm">—</span>
        ) : member.courses.length ? (
          <ul
            aria-label={`Courses ${name} teaches`}
            className="m-0 flex list-none flex-wrap gap-1 p-0"
          >
            {member.courses.map((c) => (
              <li
                key={c.id}
                className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700"
              >
                {c.title}
              </li>
            ))}
          </ul>
        ) : (
          <StatusPill tone="warning">None assigned</StatusPill>
        )}
      </td>
      <td className="px-4 py-3">
        <div className="flex flex-wrap justify-end gap-2">
          {!member.passwordSet ? (
            <ResendLinkButton student={{ user: { ...member } }} />
          ) : null}
          {member.role === "TUTOR" ? (
            <button
              type="button"
              id={`assign-${member.id}`}
              onClick={() => onAssign(member)}
              aria-label={`Assign courses to ${name}`}
              className="hover:bg-muted inline-flex h-9 items-center rounded-md border px-3 text-xs font-semibold whitespace-nowrap"
            >
              Assign courses
            </button>
          ) : null}
        </div>
      </td>
    </tr>
  );
}

function StaffView() {
  const staff = useStaffQuery();
  const [adding, setAdding] = useState(false);
  const [assigning, setAssigning] = useState<StaffMember | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  // The dialog unmounts as it closes, so put focus back on the row's button ourselves
  const focusAssign = (id: string) =>
    requestAnimationFrame(() =>
      document.getElementById(`assign-${id}`)?.focus(),
    );
  const list = staff.data ?? [];
  const unassigned = list.filter(
    (m) => m.role === "TUTOR" && m.courses.length === 0,
  ).length;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="text-2xl font-bold">Staff</h1>
          <p className="text-muted-foreground text-sm">
            Admins see everything. Tutors see only the courses assigned to them,
            and never see payments.
          </p>
        </div>
        <button
          type="button"
          ref={addButton}
          onClick={() => setAdding(true)}
          className={primaryBtn}
        >
          <UserPlus className="size-4" aria-hidden /> Add staff
        </button>
      </div>

      {unassigned ? (
        <p
          role="status"
          className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"
        >
          {unassigned === 1 ? "1 tutor has" : `${unassigned} tutors have`} no
          courses yet, so they see an empty dashboard. Use Assign courses on
          their row.
        </p>
      ) : null}

      <div className="bg-background relative overflow-x-auto rounded-lg border">
        {staff.isError ? (
          <ErrorEmptyState onRetry={staff.refetch} />
        ) : (
          <table className="w-full min-w-[720px] text-sm">
            <caption className="sr-only">Staff accounts</caption>
            <thead>
              <tr className="text-muted-foreground text-left">
                <th scope="col" className="px-4 py-3 font-medium">
                  Name
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Role
                </th>
                <th scope="col" className="px-4 py-3 font-medium">
                  Courses they teach
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody aria-busy={staff.isLoading}>
              {staff.isLoading ? (
                <tr>
                  <td colSpan={4} className="px-4 py-6">
                    <div className="bg-muted h-5 animate-pulse rounded" />
                  </td>
                </tr>
              ) : list.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="text-muted-foreground px-4 py-8 text-center"
                  >
                    No staff accounts yet.
                  </td>
                </tr>
              ) : (
                list.map((member) => (
                  <StaffRow
                    key={member.id}
                    member={member}
                    onAssign={setAssigning}
                  />
                ))
              )}
            </tbody>
          </table>
        )}
      </div>

      <AddStaffDialog
        open={adding}
        onOpenChange={setAdding}
        returnFocus={() => addButton.current?.focus()}
      />
      {assigning ? (
        <AssignDialog
          key={assigning.id}
          member={assigning}
          onClose={() => {
            setAssigning(null);
            focusAssign(assigning.id);
          }}
          returnFocus={() => focusAssign(assigning.id)}
        />
      ) : null}
    </div>
  );
}

export default function StaffPage() {
  return (
    <RoleGate allow="enrolments">
      <StaffView />
    </RoleGate>
  );
}
