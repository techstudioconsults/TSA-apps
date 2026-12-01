"use client";

import { keepPreviousData } from "@tanstack/react-query";

import { createServiceHooks } from "@/lib/react-query/use-service-query";
import { queryKeys } from "@/lib/react-query/query-keys";
import { teachingService } from "./teaching.service";
import type { TutorStudentFilters } from "./teaching.types";

const { useServiceQuery } = createServiceHooks(teachingService);

export function useTutorTodayQuery(enabled = true) {
  return useServiceQuery(
    queryKeys.teaching.today,
    (service) => service.getToday(),
    { enabled },
  );
}

export function useTutorStudentsQuery(
  filters: TutorStudentFilters,
  enabled = true,
) {
  return useServiceQuery(
    queryKeys.teaching.students(filters),
    (service) => service.listStudents(filters),
    { placeholderData: keepPreviousData, enabled },
  );
}

export function useTutorStudentQuery(id: string) {
  return useServiceQuery(queryKeys.teaching.student(id), (service) =>
    service.getStudent(id),
  );
}
