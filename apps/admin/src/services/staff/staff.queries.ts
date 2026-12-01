"use client";

import { createServiceHooks } from "@/lib/react-query/use-service-query";
import { queryKeys } from "@/lib/react-query/query-keys";
import { staffService } from "./staff.service";
import type { NewStaff } from "./staff.types";

const { useServiceQuery, useServiceMutation } =
  createServiceHooks(staffService);

export function useStaffQuery(enabled = true) {
  return useServiceQuery(queryKeys.staff.list, (service) => service.list(), {
    enabled,
  });
}

export function useAddStaffMutation() {
  return useServiceMutation((service, staff: NewStaff) => service.add(staff), {
    invalidateQueries: () => [queryKeys.staff.all],
  });
}

export function useAssignCoursesMutation() {
  return useServiceMutation(
    (service, payload: { id: string; courseIds: string[] }) =>
      service.assignCourses(payload),
    // The tutor's course list and Course content change too
    {
      invalidateQueries: () => [queryKeys.staff.all, queryKeys.learning.all],
    },
  );
}
