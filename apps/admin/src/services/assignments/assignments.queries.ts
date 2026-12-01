"use client";

import { createServiceHooks } from "@/lib/react-query/use-service-query";
import { queryKeys } from "@/lib/react-query/query-keys";
import { assignmentsService } from "./assignments.service";
import type { AssignmentForm } from "./assignments.types";

const { useServiceQuery, useServiceMutation } =
  createServiceHooks(assignmentsService);

const everything = () => [queryKeys.assignments.all];

export function useAssignmentsQuery(courseId?: string) {
  return useServiceQuery(queryKeys.assignments.list(courseId ?? ""), (s) =>
    s.list(courseId),
  );
}

export function useAssignmentQuery(id: string) {
  return useServiceQuery(queryKeys.assignments.one(id), (s) => s.one(id), {
    enabled: Boolean(id),
  });
}

export function useMarkingQueueQuery(enabled = true) {
  return useServiceQuery(queryKeys.assignments.queue, (s) => s.queue(), {
    enabled,
  });
}

export function useSubmissionQuery(id: string) {
  return useServiceQuery(
    queryKeys.assignments.submission(id),
    (s) => s.submission(id),
    { enabled: Boolean(id) },
  );
}

export function useStudentWorkQuery(studentId: string) {
  return useServiceQuery(
    queryKeys.assignments.studentWork(studentId),
    (s) => s.studentWork(studentId),
    { enabled: Boolean(studentId) },
  );
}

export function useCertificateRulesQuery() {
  return useServiceQuery(queryKeys.assignments.rules, (s) => s.rules());
}

export function useCreateAssignmentMutation() {
  return useServiceMutation(
    (s, payload: { form: AssignmentForm; publish: boolean }) =>
      s.create(payload),
    { invalidateQueries: everything },
  );
}

export function useUpdateAssignmentMutation() {
  return useServiceMutation(
    (
      s,
      payload: { id: string; form: AssignmentForm; lockedQuestions?: boolean },
    ) => s.update(payload),
    { invalidateQueries: everything },
  );
}

export function usePublishAssignmentMutation() {
  return useServiceMutation(
    (s, payload: { id: string; published: boolean }) => s.publish(payload),
    { invalidateQueries: everything },
  );
}

export function useDeleteAssignmentMutation() {
  return useServiceMutation((s, id: string) => s.remove(id), {
    invalidateQueries: everything,
  });
}

export function useMarkMutation() {
  return useServiceMutation(
    (s, payload: { id: string; mark: number; feedback: string }) =>
      s.mark(payload),
    { invalidateQueries: everything },
  );
}

export function useAskToResubmitMutation() {
  return useServiceMutation(
    (s, payload: { id: string; feedback: string }) => s.askToResubmit(payload),
    { invalidateQueries: everything },
  );
}

export function useSetCertificateRuleMutation() {
  return useServiceMutation(
    (
      s,
      payload: {
        courseId: string;
        requireAllLectures: boolean;
        requireAllWork: boolean;
      },
    ) => s.setRule(payload),
    { invalidateQueries: () => [queryKeys.assignments.rules] },
  );
}
