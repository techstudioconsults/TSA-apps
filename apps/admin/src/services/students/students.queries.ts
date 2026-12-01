"use client";

import { keepPreviousData } from "@tanstack/react-query";

import { createServiceHooks } from "@/lib/react-query/use-service-query";
import { queryKeys } from "@/lib/react-query/query-keys";
import { studentsService } from "./students.service";
import type { NewStudent, StudentFilters } from "./students.types";

const { useServiceQuery, useServiceMutation } =
  createServiceHooks(studentsService);

export function useStudentsQuery(filters: StudentFilters) {
  return useServiceQuery(
    queryKeys.students.list(filters),
    (service) => service.getStudents(filters),
    { placeholderData: keepPreviousData },
  );
}

export function useStudentCohortsQuery(courseId: string) {
  return useServiceQuery(
    queryKeys.students.cohorts(courseId),
    (service) => service.getCohorts(courseId),
    { enabled: Boolean(courseId) },
  );
}

export function useCreateStudentMutation() {
  return useServiceMutation(
    (service, payload: NewStudent) => service.createStudent(payload),
    { invalidateQueries: () => [queryKeys.students.all] },
  );
}

export function useSendStudentPasswordLinkMutation() {
  return useServiceMutation((service, userId: string) =>
    service.sendPasswordLink(userId),
  );
}
