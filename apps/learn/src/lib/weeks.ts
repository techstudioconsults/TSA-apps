import type {
  CourseOutline,
  MyCourse,
  OutlineSection,
} from "@/services/learn/learn.types";

/**
 * Module titles from the Thinkific import look like "Frontend Part One · Week 1: Introduction".
 * The part before " · " groups weeks on the Course page; the rest is the week's own title.
 */
export function splitWeekTitle(title: string): {
  part: string | null;
  week: string;
} {
  const at = title.indexOf(" · ");
  if (at <= 0) return { part: null, week: title.trim() };
  return { part: title.slice(0, at).trim(), week: title.slice(at + 3).trim() };
}

export interface WeekGroup {
  part: string | null;
  weeks: { section: OutlineSection; number: number }[];
}

/** Consecutive weeks with the same part, numbered from 1 across the whole course. */
export function groupWeeks(sections: OutlineSection[]): WeekGroup[] {
  const groups: WeekGroup[] = [];
  sections.forEach((section, index) => {
    const { part } = splitWeekTitle(section.title);
    const last = groups[groups.length - 1];
    if (last && last.part === part)
      last.weeks.push({ section, number: index + 1 });
    else groups.push({ part, weeks: [{ section, number: index + 1 }] });
  });
  return groups;
}

/** "Weeks 1 to 7", "Week 17" */
export function weekRange(group: WeekGroup): string {
  const first = group.weeks[0]?.number;
  const last = group.weeks[group.weeks.length - 1]?.number;
  if (first === undefined) return "";
  return first === last ? `Week ${first}` : `Weeks ${first} to ${last}`;
}

export function doneCount(section: OutlineSection): number {
  return section.lectures.filter((lecture) => lecture.completed).length;
}

/**
 * The week to show on Home: the API's current week, or (older API) the first unfinished one.
 */
export function currentWeek(
  outline: CourseOutline,
): { section: OutlineSection; number: number } | null {
  const sections = outline.sections;
  if (!sections.length) return null;
  let index = outline.currentSectionId
    ? sections.findIndex((s) => s.id === outline.currentSectionId)
    : -1;
  if (index < 0)
    index = sections.findIndex((s) => doneCount(s) < s.lectures.length);
  if (index < 0) index = sections.length - 1;
  return { section: sections[index], number: index + 1 };
}

/** The lecture to resume: the API's choice, or (older API) the first unfinished one in the week. */
export function nextLectureId(
  outline: CourseOutline,
  week: OutlineSection | null,
): string | null {
  if (outline.nextLectureId !== undefined) return outline.nextLectureId ?? null;
  return (
    week?.lectures.find((lecture) => !lecture.completed && !lecture.locked)
      ?.id ?? null
  );
}

/**
 * The course Home is about. Most students have exactly one; with several, the one with
 * access and the most recent activity wins, then the newest enrolment (the API lists newest first).
 */
export function pickPrimaryCourse(courses: MyCourse[]): MyCourse | null {
  if (!courses.length) return null;
  const time = (course: MyCourse) =>
    course.progress.lastActivityAt
      ? new Date(course.progress.lastActivityAt).getTime()
      : 0;
  const active = courses.filter((course) => course.active);
  const pool = active.length ? active : courses;
  return pool.reduce(
    (best, course) => (time(course) > time(best) ? course : best),
    pool[0],
  );
}

export function courseHref(course: {
  slug: string | null;
  id: string;
}): string {
  return `/courses/${course.slug ?? course.id}`;
}
