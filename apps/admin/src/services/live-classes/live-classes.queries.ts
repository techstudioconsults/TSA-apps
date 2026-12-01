"use client";

import { keepPreviousData } from "@tanstack/react-query";

import { createServiceHooks } from "@/lib/react-query/use-service-query";
import { queryKeys } from "@/lib/react-query/query-keys";
import { liveClassesService } from "./live-classes.service";
import type { LiveClassChanges, NewLiveClass } from "./live-classes.types";

const { useServiceQuery, useServiceMutation } =
  createServiceHooks(liveClassesService);

export function useLiveClassesQuery(
  range: { from?: string; to?: string },
  enabled = true,
) {
  return useServiceQuery(
    queryKeys.liveClasses.range(range),
    (service) => service.list(range),
    { placeholderData: keepPreviousData, enabled },
  );
}

export function useLiveClassCohortsQuery(enabled = true) {
  return useServiceQuery(
    queryKeys.liveClasses.cohorts,
    (service) => service.cohorts(),
    { enabled },
  );
}

export function useCreateLiveClassMutation() {
  return useServiceMutation(
    (service, payload: NewLiveClass) => service.create(payload),
    { invalidateQueries: () => [queryKeys.liveClasses.all] },
  );
}

export function useUpdateLiveClassMutation() {
  return useServiceMutation(
    (service, payload: { id: string; changes: LiveClassChanges }) =>
      service.update(payload),
    { invalidateQueries: () => [queryKeys.liveClasses.all] },
  );
}

export function useDeleteLiveClassMutation() {
  return useServiceMutation(
    (service, payload: { id: string; following: boolean }) =>
      service.remove(payload),
    { invalidateQueries: () => [queryKeys.liveClasses.all] },
  );
}
