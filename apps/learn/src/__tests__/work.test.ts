import { describe, expect, it } from "vitest";

import {
  dueLabel,
  dueSoon,
  matchesFilter,
  unanswered,
  type WorkItem,
} from "../lib/work";

const item = (
  id: string,
  state: WorkItem["state"],
  dueAt: string | null,
): WorkItem => ({
  id,
  kind: "assignment",
  title: id,
  course: { id: "c", title: "Course", slug: null },
  week: null,
  dueDate: dueAt ? dueAt.slice(0, 10) : null,
  dueTime: null,
  dueAt,
  overdue: false,
  maxMarks: 10,
  passMark: 5,
  questionCount: 0,
  state,
  submittedAt: null,
  late: null,
  mark: null,
  passed: null,
});

describe("work filters", () => {
  it("puts sent-back work in To do and handed-in work apart", () => {
    expect(matchesFilter(item("a", "resubmit", null), "todo")).toBe(true);
    expect(matchesFilter(item("a", "draft", null), "todo")).toBe(true);
    expect(matchesFilter(item("a", "submitted", null), "todo")).toBe(false);
    expect(matchesFilter(item("a", "submitted", null), "handed_in")).toBe(true);
    expect(matchesFilter(item("a", "marked", null), "marked")).toBe(true);
    expect(matchesFilter(item("a", "marked", null), "all")).toBe(true);
  });
});

describe("due soon", () => {
  const now = new Date("2026-12-01T12:00:00Z");
  it("lists unfinished work due within a week, overdue first", () => {
    const list = dueSoon(
      [
        item("later", "not_started", "2026-12-20T22:59:59.999Z"),
        item("soon", "draft", "2026-12-03T22:59:59.999Z"),
        item("overdue", "not_started", "2026-11-30T22:59:59.999Z"),
        item("done", "submitted", "2026-12-02T22:59:59.999Z"),
        item("none", "not_started", null),
      ],
      now,
    );
    expect(list.map((i) => i.id)).toEqual(["overdue", "soon"]);
  });
});

describe("labels", () => {
  it("shows due dates in WAT with a default time", () => {
    expect(dueLabel("2026-12-08", null)).toBe("Tue 8 Dec, 11:59 PM WAT");
    expect(dueLabel("2026-12-08", "09:30")).toBe("Tue 8 Dec, 9:30 AM WAT");
    expect(dueLabel(null, null)).toBe("No due date");
  });
  it("finds unanswered questions", () => {
    expect(unanswered([1, null, 0], 4)).toEqual([2, 4]);
    expect(unanswered([0, 1], 2)).toEqual([]);
  });
});
