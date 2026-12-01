"use client";

import { MessageCircle, Search } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";

import { ErrorEmptyState } from "@workspace/ui/lib";
import {
  lastSeen,
  STATUS,
  STATUS_ORDER,
  whatsAppLink,
} from "@/lib/student-status";
import { useCoursesSummaryQuery } from "@/services/learning/learning.queries";
import type {
  StudentSort,
  StudentStatus,
} from "@/services/students/students.types";
import { useTutorStudentsQuery } from "@/services/teaching/teaching.queries";
import { RoleGate } from "../learning/_components/role-gate";
import { StatusPill } from "../learning/_components/status-pill";
import { formatDate } from "../learning/_components/utils";

const field =
  "border-input bg-background h-10 w-full min-w-0 rounded-md border px-3 text-sm";
const secondaryBtn =
  "hover:bg-muted inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-semibold disabled:opacity-50";
// A tutor only sees students who have (or had) access to one of their courses
const TUTOR_STATUSES = STATUS_ORDER.filter((s) => s !== "no_access");

function MyStudentsView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const courseId = params.get("course") ?? "";
  const q = params.get("q") ?? "";
  const status = (params.get("status") ?? "") as StudentStatus | "";
  const sort = (params.get("sort") ?? "newest") as StudentSort;
  const page = Math.max(1, Number(params.get("page")) || 1);

  const [search, setSearch] = useState(q);
  const courses = useCoursesSummaryQuery();
  const students = useTutorStudentsQuery({ q, courseId, status, sort, page });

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
  const filtered = Boolean(q || courseId || status);
  const noCourses = courses.isSuccess && courses.data.length === 0;
  const multiCourse = (courses.data?.length ?? 0) > 1;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-bold">My students</h1>
        <p className="text-muted-foreground text-sm">
          Everyone with access to your courses: progress and activity only.
          Payments stay with admins.
        </p>
      </div>

      {noCourses ? (
        <section className="bg-background flex max-w-[640px] flex-col gap-2 rounded-lg border p-5">
          <h2 className="text-base font-semibold">
            No courses assigned to you yet
          </h2>
          <p className="text-muted-foreground text-sm">
            Your students appear here once an admin assigns your courses on the
            Staff page.
          </p>
        </section>
      ) : (
        <>
          <div className="flex flex-wrap items-end gap-3">
            {multiCourse ? (
              <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-72">
                <label htmlFor="my-course" className="text-sm font-medium">
                  Course
                </label>
                <select
                  id="my-course"
                  value={courseId}
                  onChange={(e) =>
                    setParams({ course: e.target.value || null, page: null })
                  }
                  className={field}
                >
                  <option value="">All my courses</option>
                  {courses.data?.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
            ) : null}
            <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-48">
              <label htmlFor="my-status" className="text-sm font-medium">
                Status
              </label>
              <select
                id="my-status"
                value={status}
                onChange={(e) =>
                  setParams({ status: e.target.value || null, page: null })
                }
                className={field}
              >
                <option value="">Any status</option>
                {TUTOR_STATUSES.map((value) => (
                  <option key={value} value={value}>
                    {STATUS[value].label}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex w-full min-w-0 flex-col gap-1.5 sm:w-44">
              <label htmlFor="my-sort" className="text-sm font-medium">
                Sort
              </label>
              <select
                id="my-sort"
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
              <label htmlFor="my-search" className="sr-only">
                Search your students by name, email or WhatsApp number
              </label>
              <Search
                className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2"
                aria-hidden
              />
              <input
                id="my-search"
                type="search"
                spellCheck={false}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name or email"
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
              <div className="relative overflow-x-auto">
                <table className="w-full min-w-[720px] text-sm">
                  <caption className="sr-only">Your students</caption>
                  <thead>
                    <tr className="text-muted-foreground text-left">
                      <th scope="col" className="px-4 py-3 font-medium">
                        Student
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Course and cohort
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Progress
                      </th>
                      <th scope="col" className="px-4 py-3 font-medium">
                        Status
                      </th>
                      <th scope="col" className="px-4 py-3">
                        <span className="sr-only">Message</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody aria-busy={students.isFetching}>
                    {students.isLoading
                      ? Array.from({ length: 6 }).map((_, i) => (
                          <tr key={i} className="border-t">
                            <td colSpan={5} className="px-4 py-3">
                              <div className="bg-muted h-5 animate-pulse rounded" />
                            </td>
                          </tr>
                        ))
                      : rows.map((student) => {
                          const name =
                            `${student.user.firstName} ${student.user.lastName}`.trim();
                          const st = STATUS[student.status];
                          const wa = whatsAppLink(
                            student.whatsAppNumber,
                            `Hello ${student.user.firstName}, this is your tutor at Tech Studio Academy.`,
                          );
                          return (
                            <tr key={student.id} className="border-t align-top">
                              <td className="max-w-[240px] px-4 py-3">
                                <Link
                                  href={`/my-students/${student.id}`}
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
                              </td>
                              <td className="max-w-[240px] px-4 py-3">
                                <span className="line-clamp-2">
                                  {student.access?.course.title ?? "—"}
                                </span>
                                <span className="text-muted-foreground line-clamp-1 text-xs">
                                  {student.cohort?.title ?? "No cohort"}
                                </span>
                              </td>
                              <td className="min-w-[140px] px-4 py-3">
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
                                  <span className="text-muted-foreground">
                                    —
                                  </span>
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span title={st.hint}>
                                  <StatusPill tone={st.tone}>
                                    {st.label}
                                  </StatusPill>
                                </span>
                                <div className="text-muted-foreground mt-1 text-xs whitespace-nowrap">
                                  {student.status === "access_ending" ||
                                  student.status === "access_ended"
                                    ? `Ends ${formatDate(student.access?.expiresAt)}`
                                    : `Last active: ${lastSeen(student.lastActivityAt).toLowerCase()}`}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-right">
                                {wa ? (
                                  <a
                                    href={wa}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    aria-label={`Message ${name} on WhatsApp`}
                                    className="hover:bg-muted inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-semibold whitespace-nowrap"
                                  >
                                    <MessageCircle
                                      className="size-3.5"
                                      aria-hidden
                                    />{" "}
                                    Message
                                  </a>
                                ) : null}
                              </td>
                            </tr>
                          );
                        })}
                    {!students.isLoading && rows.length === 0 ? (
                      <tr className="border-t">
                        <td
                          colSpan={5}
                          className="text-muted-foreground px-4 py-8 text-center"
                        >
                          {filtered ? (
                            <>
                              No students match.{" "}
                              <button
                                type="button"
                                onClick={() => {
                                  setSearch("");
                                  setParams({
                                    q: null,
                                    course: null,
                                    status: null,
                                    page: null,
                                  });
                                }}
                                className="text-primary font-semibold hover:underline"
                              >
                                Clear filters
                              </button>
                            </>
                          ) : (
                            "No students have access to your courses yet."
                          )}
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </div>
              {meta && meta.totalPages > 1 ? (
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
                    Page {page} of {meta.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= meta.totalPages}
                    onClick={() => setParams({ page: String(page + 1) })}
                    className={secondaryBtn}
                  >
                    Next
                  </button>
                </nav>
              ) : null}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function MyStudentsPage() {
  return (
    <RoleGate allow="content">
      <Suspense>
        <MyStudentsView />
      </Suspense>
    </RoleGate>
  );
}
