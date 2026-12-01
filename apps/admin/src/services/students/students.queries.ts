"use client";

import { keepPreviousData } from "@tanstack/react-query";

import { createServiceHooks } from "@/lib/react-query/use-service-query";
import { queryKeys } from "@/lib/react-query/query-keys";
import { studentsService } from "./students.service";
import type {
  DashboardStudentFilters,
  NewPayment,
  NewStudent,
  StudentFilters,
} from "./students.types";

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

export function useDashboardStudentsQuery(filters: DashboardStudentFilters) {
  return useServiceQuery(
    queryKeys.students.dashboard(filters),
    (service) => service.listStudents(filters),
    { placeholderData: keepPreviousData },
  );
}

export function useStudentDetailQuery(id: string) {
  return useServiceQuery(queryKeys.students.detail(id), (service) =>
    service.getStudent(id),
  );
}

export function useTodayQuery(enabled = true) {
  return useServiceQuery(
    queryKeys.students.today,
    (service) => service.getToday(),
    {
      enabled,
    },
  );
}

export function useRecordPaymentMutation() {
  return useServiceMutation(
    (service, payment: NewPayment) => service.recordPayment(payment),
    { invalidateQueries: () => [queryKeys.students.all] },
  );
}
