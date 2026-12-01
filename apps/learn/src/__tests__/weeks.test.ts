import { describe, expect, it } from "vitest";

import { formatWhatsApp, supportLink } from "../lib/config";
import {
  currentWeek,
  groupWeeks,
  nextLectureId,
  pickPrimaryCourse,
  splitWeekTitle,
  weekRange,
} from "../lib/weeks";
import type {
  CourseOutline,
  MyCourse,
  OutlineSection,
} from "../services/learn/learn.types";

const section = (
  id: string,
  title: string,
  done: boolean[],
): OutlineSection => ({
  id,
  title,
  lectures: done.map((completed, i) => ({
    id: `${id}-l${i + 1}`,
    title: `Lecture ${i + 1}`,
    type: "video",
    durationSeconds: 600,
    isPreview: false,
    locked: false,
    completed,
    lastPositionSeconds: 0,
  })),
});

const outline = (
  sections: OutlineSection[],
  extra: Partial<CourseOutline> = {},
): CourseOutline => ({
  course: {
    id: "c1",
    title: "Fullstack Development Online",
    slug: "fullstack",
    about: "",
  },
  enrolment: { id: "e1", active: true, expiresAt: null, completedAt: null },
  progress: { completedLectures: 0, totalLectures: 0, percent: 0 },
  sections,
  ...extra,
});

const course = (
  slug: string,
  active: boolean,
  lastActivityAt: string | null,
): MyCourse => ({
  enrolmentId: slug,
  active,
  expiresAt: null,
  completedAt: null,
  course: { id: slug, title: slug, slug, about: "" },
  progress: {
    completedLectures: 0,
    totalLectures: 10,
    percent: 0,
    lastActivityAt,
  },
});

describe("splitWeekTitle", () => {
  it("splits the part from the week", () => {
    expect(
      splitWeekTitle(
        "Frontend Part One · Week 1: Introduction To Web Development",
      ),
    ).toEqual({
      part: "Frontend Part One",
      week: "Week 1: Introduction To Web Development",
    });
  });

  it("leaves titles without a part alone", () => {
    expect(splitWeekTitle("Week One")).toEqual({
      part: null,
      week: "Week One",
    });
  });
});

describe("groupWeeks", () => {
  const sections = [
    section("a", "Frontend Part One · Week 1", [true]),
    section("b", "Frontend Part One · Week 2", [false]),
    section("c", "Backend · Week 11", [false]),
  ];

  it("groups consecutive weeks of the same part and numbers them across the course", () => {
    const groups = groupWeeks(sections);
    expect(groups.map((g) => g.part)).toEqual(["Frontend Part One", "Backend"]);
    expect(groups[1].weeks[0].number).toBe(3);
    expect(weekRange(groups[0])).toBe("Weeks 1 to 2");
    expect(weekRange(groups[1])).toBe("Week 3");
  });

  it("puts a course with no parts in one group", () => {
    expect(groupWeeks([section("a", "Week One", [])])).toHaveLength(1);
  });
});

describe("currentWeek and nextLectureId", () => {
  const weeks = [
    section("w1", "Week 1", [true, true]),
    section("w2", "Week 2", [true, false, false]),
  ];

  it("uses the API's current week and next lecture", () => {
    const o = outline(weeks, {
      currentSectionId: "w1",
      nextLectureId: "w1-l2",
    });
    expect(currentWeek(o)?.number).toBe(1);
    expect(nextLectureId(o, currentWeek(o)!.section)).toBe("w1-l2");
  });

  it("falls back to the first unfinished week with an older API", () => {
    const o = outline(weeks);
    expect(currentWeek(o)?.section.id).toBe("w2");
    expect(nextLectureId(o, currentWeek(o)!.section)).toBe("w2-l2");
  });

  it("has no next lecture when the API says everything is done", () => {
    const o = outline(weeks, { currentSectionId: "w2", nextLectureId: null });
    expect(nextLectureId(o, currentWeek(o)!.section)).toBeNull();
  });

  it("handles an empty course", () => {
    expect(currentWeek(outline([]))).toBeNull();
  });
});

describe("pickPrimaryCourse", () => {
  it("prefers a course with access and the latest activity", () => {
    const picked = pickPrimaryCourse([
      course("old", true, "2026-11-01T00:00:00Z"),
      course("recent", true, "2026-11-30T00:00:00Z"),
      course("ended", false, "2026-12-01T00:00:00Z"),
    ]);
    expect(picked?.course.slug).toBe("recent");
  });

  it("falls back to the newest enrolment when nothing was watched", () => {
    expect(
      pickPrimaryCourse([
        course("newest", true, null),
        course("older", true, null),
      ])?.course.slug,
    ).toBe("newest");
  });

  it("shows an ended course when there is nothing else", () => {
    expect(pickPrimaryCourse([course("ended", false, null)])?.course.slug).toBe(
      "ended",
    );
    expect(pickPrimaryCourse([])).toBeNull();
  });
});

describe("support links", () => {
  it("opens WhatsApp with the message ready", () => {
    expect(supportLink("Hello, I'd like to renew")).toBe(
      "https://wa.me/2348056713508?text=Hello%2C%20I'd%20like%20to%20renew",
    );
    expect(supportLink()).toBe("https://wa.me/2348056713508");
  });

  it("formats the number for reading", () => {
    expect(formatWhatsApp("2348056713508")).toBe("+234 805 671 3508");
  });
});
