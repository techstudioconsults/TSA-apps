"use client";

import { PlaySquare, Users } from "lucide-react";
import Link from "next/link";

import { ErrorEmptyState } from "@workspace/ui/lib";
import { useCoursesSummaryQuery } from "@/services/learning/learning.queries";
import type { CourseContentSummary } from "@/services/learning/learning.types";
import { RoleGate } from "../learning/_components/role-gate";
import { StatusPill } from "../learning/_components/status-pill";

const card = "bg-background flex min-w-0 flex-col gap-3 rounded-lg border p-5";
const primaryBtn =
  "bg-primary text-primary-foreground inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold no-underline";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold no-underline";

function VideoState({ course }: { course: CourseContentSummary }) {
  if (course.failed)
    return (
      <StatusPill tone="danger">
        {course.failed} {course.failed === 1 ? "video" : "videos"} failed
      </StatusPill>
    );
  if (course.processing)
    return <StatusPill tone="info">{course.processing} processing</StatusPill>;
  if (!course.lectures)
    return <StatusPill tone="neutral">No lectures yet</StatusPill>;
  return <StatusPill tone="success">All videos ready</StatusPill>;
}

function CourseCard({ course }: { course: CourseContentSummary }) {
  const stats = [
    `${course.sections} ${course.sections === 1 ? "module" : "modules"}`,
    `${course.lectures} ${course.lectures === 1 ? "lecture" : "lectures"}`,
    `${course.enrolled} ${course.enrolled === 1 ? "student" : "students"} with access`,
    `Average progress ${course.averageProgress}%`,
  ];
  const drafts = course.lectures - course.published;
  return (
    <section aria-labelledby={`course-${course.id}`} className={card}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2
          id={`course-${course.id}`}
          className="min-w-0 text-base font-semibold [overflow-wrap:anywhere]"
        >
          {course.title}
        </h2>
        <VideoState course={course} />
      </div>
      <ul className="text-muted-foreground m-0 flex list-none flex-wrap gap-x-5 gap-y-1 p-0 text-sm">
        {stats.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
      {drafts > 0 ? (
        <p className="text-sm">
          {drafts} {drafts === 1 ? "lecture isn't" : "lectures aren't"}{" "}
          published yet
          {course.readyToPublish
            ? `; ${course.readyToPublish} ready to publish`
            : ""}
          .
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <Link href={`/learning/${course.id}`} className={primaryBtn}>
          <PlaySquare className="size-4" aria-hidden /> Edit lectures
        </Link>
        <Link
          href={`/my-students?course=${course.id}`}
          className={secondaryBtn}
          aria-label={`See students on ${course.title}`}
        >
          <Users className="size-4" aria-hidden /> See students
        </Link>
      </div>
    </section>
  );
}

function MyCoursesView() {
  const courses = useCoursesSummaryQuery();
  const list = courses.data ?? [];
  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">My courses</h1>
        <p className="text-muted-foreground text-sm">
          You see only the courses an admin has assigned to you. Course details,
          cohorts and fees stay with admins.
        </p>
      </div>
      {courses.isLoading ? (
        <div
          role="status"
          aria-label="Loading your courses"
          className="grid grid-cols-1 gap-4 lg:grid-cols-2"
        >
          {Array.from({ length: 2 }).map((_, i) => (
            <div key={i} className="bg-muted h-44 animate-pulse rounded-lg" />
          ))}
        </div>
      ) : courses.isError ? (
        <ErrorEmptyState onRetry={courses.refetch} />
      ) : list.length === 0 ? (
        <section className={`${card} max-w-[640px]`}>
          <h2 className="text-base font-semibold">
            No courses assigned to you yet
          </h2>
          <p className="text-muted-foreground text-sm">
            An admin assigns courses on the Staff page. Once they do, the course
            appears here and you can edit its lectures.
          </p>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {list.map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function MyCoursesPage() {
  return (
    <RoleGate allow="content">
      <MyCoursesView />
    </RoleGate>
  );
}
