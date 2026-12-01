/** Student work: assignments and quizzes, and certificates. Due dates are Lagos time (WAT). */

import { dayLabel, timeLabel } from "./schedule";

export type WorkState =
  | "not_started"
  | "draft"
  | "submitted"
  | "resubmit"
  | "marked";

export interface WorkItem {
  id: string;
  kind: "assignment" | "quiz";
  title: string;
  course: { id: string; title: string; slug: string | null };
  week: { number: number; title: string } | null;
  dueDate: string | null;
  dueTime: string | null;
  dueAt: string | null;
  overdue: boolean;
  maxMarks: number;
  passMark: number;
  questionCount: number;
  state: WorkState;
  submittedAt: string | null;
  late: boolean | null;
  mark: number | null;
  passed: boolean | null;
}

export interface WorkDetail extends Omit<
  WorkItem,
  "questionCount" | "submittedAt" | "late" | "mark" | "passed"
> {
  instructions: string;
  acceptsLink: boolean;
  acceptsText: boolean;
  canChange: boolean;
  questions: {
    id: string;
    text: string;
    options: string[];
    correctIndex?: number;
  }[];
  submission: {
    link: string | null;
    text: string | null;
    note: string | null;
    answers: (number | null)[] | null;
    submittedAt: string | null;
    savedAt: string | null;
    late: boolean;
    mark: number | null;
    passed: boolean | null;
    feedback: string | null;
    markedBy: string | null;
    markedAt: string | null;
  } | null;
}

export interface CertificateStatus {
  course: { id: string; title: string };
  rule: { requireAllLectures: boolean; requireAllWork: boolean; text: string };
  lectures: { done: number; total: number };
  work: { passed: number; total: number };
  met: boolean;
  certificate: { code: string; name: string; issuedAt: string } | null;
}

export interface VerifiedCertificate {
  code: string;
  name: string;
  course: string;
  issuedAt: string;
  issuer: string;
}

export type WorkFilter = "all" | "todo" | "handed_in" | "marked";

/** To do: nothing handed in yet, or sent back. Handed in: waiting for the tutor. */
export function matchesFilter(
  item: Pick<WorkItem, "state">,
  filter: WorkFilter,
): boolean {
  switch (filter) {
    case "todo":
      return (
        item.state === "not_started" ||
        item.state === "draft" ||
        item.state === "resubmit"
      );
    case "handed_in":
      return item.state === "submitted";
    case "marked":
      return item.state === "marked";
    default:
      return true;
  }
}

export const STATE_LABEL: Record<WorkState, string> = {
  not_started: "Not started",
  draft: "Draft saved",
  submitted: "Handed in",
  resubmit: "Sent back to you",
  marked: "Marked",
};

/** "Tue 8 Dec, 11:59 PM WAT" */
export function dueLabel(date: string | null, time: string | null): string {
  if (!date) return "No due date";
  return `${dayLabel(date, "short")}, ${timeLabel(time || "23:59")} WAT`;
}

/** Work still to do that's due within `days` (overdue included), soonest first. */
export function dueSoon(
  items: WorkItem[],
  now = new Date(),
  days = 7,
): WorkItem[] {
  const limit = now.getTime() + days * 86_400_000;
  return items
    .filter(
      (i) =>
        matchesFilter(i, "todo") &&
        i.dueAt &&
        new Date(i.dueAt).getTime() <= limit,
    )
    .sort((a, b) => (a.dueAt ?? "").localeCompare(b.dueAt ?? ""));
}

/** Questions still to answer, as 1-based numbers. */
export function unanswered(
  answers: (number | null)[],
  count: number,
): number[] {
  return Array.from({ length: count }, (_, i) => i)
    .filter((i) => !Number.isInteger(answers[i]))
    .map((i) => i + 1);
}
