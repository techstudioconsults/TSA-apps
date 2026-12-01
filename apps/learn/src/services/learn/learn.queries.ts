"use client";

import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import { queryKeys } from "@/lib/react-query/query-keys";
import { pickPrimaryCourse } from "@/lib/weeks";
import { learnService, type WorkPayload } from "./learn.service";

export function useMyCourses() {
  return useQuery({
    queryKey: queryKeys.courses,
    queryFn: learnService.myCourses,
  });
}

/** The course Home and the Course tab are about (see pickPrimaryCourse). */
export function usePrimaryCourse() {
  const courses = useMyCourses();
  return {
    ...courses,
    primary: courses.data ? pickPrimaryCourse(courses.data) : null,
  };
}

/** Sets the week to start at, then refreshes everything that shows progress. */
export function useChooseStart(idOrSlug: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (sectionId: string) =>
      learnService.chooseStart(idOrSlug, sectionId),
    onSuccess: (outline) => {
      client.setQueryData(queryKeys.outline(idOrSlug), outline);
      return refreshProgressViews(client);
    },
  });
}

export function useSchedule() {
  return useQuery({
    queryKey: queryKeys.schedule,
    queryFn: learnService.schedule,
    // Keeps "next class" and "on now" current while a page stays open
    refetchInterval: 5 * 60_000,
  });
}

export function useWork() {
  return useQuery({
    queryKey: queryKeys.work,
    queryFn: learnService.assignments,
  });
}

export function useWorkItem(id: string) {
  return useQuery({
    queryKey: queryKeys.workItem(id),
    queryFn: () => learnService.assignment(id),
  });
}

/** Saving or handing in returns the updated work; lists and certificates refresh. */
export function useSaveWork(id: string, mode: "draft" | "submit") {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: WorkPayload) =>
      mode === "draft"
        ? learnService.saveWork(id, body)
        : learnService.submitWork(id, body),
    onSuccess: (detail) => {
      client.setQueryData(queryKeys.workItem(id), detail);
      void client.invalidateQueries({ queryKey: queryKeys.work, exact: true });
      if (mode === "submit")
        void client.invalidateQueries({ queryKey: queryKeys.certificates });
    },
  });
}

export function useCertificates() {
  return useQuery({
    queryKey: queryKeys.certificates,
    queryFn: learnService.certificates,
  });
}

export function useContinueLearning() {
  return useQuery({
    queryKey: queryKeys.continue,
    queryFn: learnService.continueLearning,
  });
}

export function useCourseOutline(idOrSlug: string) {
  return useQuery({
    queryKey: queryKeys.outline(idOrSlug),
    queryFn: () => learnService.outline(idOrSlug),
  });
}

export function useLecture(id: string) {
  return useQuery({
    queryKey: queryKeys.lecture(id),
    queryFn: () => learnService.lecture(id),
    // The player URL is signed for 2 hours; refetch rather than reuse a stale one
    staleTime: 30 * 60 * 1000,
  });
}

/**
 * Refreshes the views that show progress. Skips the open lecture itself:
 * refetching it would issue a new signed URL and reload the video.
 */
export function refreshProgressViews(client: QueryClient) {
  return client.invalidateQueries({
    predicate: (query) =>
      query.queryKey[0] === "learn" && query.queryKey[1] !== "lecture",
  });
}

/** Marks a reading lecture as done and refreshes every view that shows progress. */
export function useCompleteLecture(lectureId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: () => learnService.complete(lectureId),
    onSuccess: () => refreshProgressViews(client),
  });
}
